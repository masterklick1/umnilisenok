import { Capacitor } from "@capacitor/core";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { Users, Baby, Sparkles, Mail, LockKeyhole, Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { getAuthError } from "@/lib/auth-errors";
import AnimatedFox from "@/components/AnimatedFox";

type Screen = "choose" | "parent" | "reset";

export default function AuthPage() {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode");
  const parentDestination = searchParams.get("next") === "checkout" ? "/checkout" : "/parent";
  const [screen, setScreen] = useState<Screen>(mode === "login" || mode === "register" ? "parent" : "choose");
  const [isSignUp, setIsSignUp] = useState(mode === "register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const { signUp, signIn, isDemo, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => setErrors({}), [language]);

  useEffect(() => {
    if (!user) return;
    if (isDemo) {
      navigate("/", { replace: true });
      return;
    }

    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.role === "child") {
          sessionStorage.setItem("activeChildId", user.id);
          navigate("/", { replace: true });
        } else {
          navigate(parentDestination, { replace: true });
        }
      });
  }, [user, isDemo, navigate, parentDestination]);

  const handleFreeTrial = () => {
    navigate("/free-trial");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    try {
      if (isSignUp) {
        if (!acceptedPolicy) {
          setErrors({ policy: t("Необходимо принять политику конфиденциальности", "Accept the Privacy Policy to create an account") });
          setIsLoading(false);
          return;
        }

        const result = z.object({
          email: z.string().email({ message: t("Неверный формат email", "Enter a valid email address") }),
          password: z.string().min(6, { message: t("Пароль должен быть минимум 6 символов", "Use at least 6 characters for your password") }),
          firstName: z.string().min(2, { message: t("Имя должно быть минимум 2 символа", "Enter at least 2 characters for your name") }),
        }).safeParse({ email, password, firstName });
        if (!result.success) {
          const fieldErrors: Record<string, string> = {};
          result.error.errors.forEach((err) => {
            if (err.path[0]) fieldErrors[err.path[0].toString()] = err.message;
          });
          setErrors(fieldErrors);
          setIsLoading(false);
          return;
        }

        const { error } = await signUp(email, password, firstName);
        if (!error) {
          const { data: { user: newUser } } = await supabase.auth.getUser();
          if (newUser) {
            await supabase.from("profiles").update({ role: "parent" }).eq("id", newUser.id);
          }
          navigate(parentDestination);
        } else {
          setErrors({ form: getAuthError(error, "sign-up", t) });
        }
      } else {
        const result = z.object({
          email: z.string().email({ message: t("Неверный формат email", "Enter a valid email address") }),
          password: z.string().min(1, { message: t("Введите пароль", "Enter your password") }),
        }).safeParse({ email, password });
        if (!result.success) {
          const fieldErrors: Record<string, string> = {};
          result.error.errors.forEach((err) => {
            if (err.path[0]) fieldErrors[err.path[0].toString()] = err.message;
          });
          setErrors(fieldErrors);
          setIsLoading(false);
          return;
        }

        const { error } = await signIn(email, password);
        if (!error) {
          navigate(parentDestination);
        } else {
          setErrors({ form: getAuthError(error, "sign-in", t) });
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const emailCheck = z.string().email().safeParse(email);
    if (!emailCheck.success) {
      setErrors({ email: t("Неверный формат email", "Enter a valid email address") });
      return;
    }

    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "https://umnilisenok.lovable.app/reset-password",
    });
    setIsLoading(false);

    if (error) {
      setErrors({ email: t("Не удалось отправить письмо. Попробуйте позже.", "We couldn't send the email. Try again later.") });
      return;
    }
    setResetSent(true);
  };

  if (screen === "reset") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary/20 via-background to-secondary/20">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <LanguageSwitcher />
            <div className="text-6xl mb-4">🔑</div>
            <CardTitle className="text-2xl">{t("Забыли пароль?", "Forgot your password?")}</CardTitle>
            <CardDescription>
              {resetSent
                ? t("Мы отправили письмо со ссылкой для смены пароля", "We sent you a password reset link")
                : t("Введите почту, на которую зарегистрирован аккаунт", "Enter the email address you used to sign up")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resetSent ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-muted-foreground">
                  {t("Письмо отправлено на", "We sent an email to")} <span className="font-medium text-foreground">{email}</span>{t(". Откройте его и перейдите по ссылке, чтобы задать новый пароль. Если письма нет — проверьте папку «Спам».", ". Follow the link to set a new password. If you can’t find the email, check your spam folder.")}
                </p>
                <Button
                  className="w-full"
                  onClick={() => {
                    setResetSent(false);
                    setScreen("parent");
                  }}
                >
                  {t("Вернуться ко входу", "Back to sign in")}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleResetRequest} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="example@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? t("Отправляем...", "Sending…") : t("Отправить ссылку", "Send reset link")}
                </Button>
              </form>
            )}
            <button
              type="button"
              onClick={() => {
                setResetSent(false);
                setScreen("parent");
              }}
              className="mt-4 block w-full text-sm text-muted-foreground hover:text-foreground"
            >
              {t("← Назад", "← Back")}
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }



  if (screen === "choose") {
    return (
      <main className="auth-scene relative flex min-h-screen items-center justify-center overflow-hidden px-3 py-5 sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 top-24 h-64 w-64 rounded-full bg-orange-200/50 blur-3xl" />
          <div className="absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-emerald-100/80 blur-3xl" />
          <div className="absolute left-[8%] top-[20%] text-3xl text-amber-400">✦</div>
          <div className="absolute right-[10%] top-[30%] text-2xl text-amber-400">✦</div>
        </div>
        <section className="auth-choice-scene relative z-10 w-full max-w-[440px] overflow-hidden rounded-[30px] border border-white/90 bg-gradient-to-b from-[#fffaf2] via-[#fffdf9] to-[#f5ffe9] shadow-[0_22px_65px_rgba(126,79,39,0.16)]">
          <header className="relative flex items-start justify-between gap-3 px-5 pb-0 pt-5 sm:px-7">
            <div className="min-w-0">
              <div className="text-[27px] font-black leading-[0.95] tracking-[-1.5px] text-[#4b2517] sm:text-[31px]">
                <span className="text-[#f47720]">У</span>мный<span className="ml-1 text-[#79a83c]">✦</span><br />
                Лисёнок<span className="text-[#f47720]">К</span>
              </div>
              <p className="mt-2 text-xs font-medium leading-snug text-[#65564d] sm:text-sm">{t("Развивающее приложение для детей", "Learning and play for children")}</p>
            </div>
            <div className="shrink-0 scale-[0.82] origin-top-right sm:scale-90">
              <LanguageSwitcher />
            </div>
          </header>
          <div aria-hidden="true" className="relative -mt-1 flex h-[178px] items-end justify-center overflow-hidden sm:h-[205px]">
            <div className="absolute bottom-0 left-0 h-16 w-full rounded-[50%] bg-gradient-to-r from-[#d9eea9] via-[#f2f7c9] to-[#c9e99a]" />
            <div className="absolute bottom-3 left-5 h-14 w-20 rounded-full bg-[#9cc96d]/70 blur-sm" />
            <div className="absolute bottom-2 right-5 h-16 w-24 rounded-full bg-[#9cc96d]/70 blur-sm" />
            <div className="relative z-10 translate-y-3">
              <AnimatedFox size={235} />
            </div>
          </div>
          <div className="relative mx-3 -mt-1 rounded-[26px] border border-white bg-white/95 px-4 pb-5 pt-5 shadow-[0_12px_32px_rgba(133,88,49,0.10)] sm:mx-5 sm:px-6">
            <div className="mb-3 text-center">
              <CardTitle className="text-[23px] font-extrabold tracking-tight text-[#432318]">{t("Умный Лисёнок", "Clever Little Fox")}</CardTitle>
              <p className="mt-1 text-sm text-[#76665d]">{t("Привет! Кто пользуется приложением?", "Hi! Who’s using the app?")}</p>
            </div>
            <div className="space-y-2.5">
              <Button size="lg" variant="outline" className="h-[62px] w-full justify-between rounded-2xl border border-[#f0dfc4] bg-[#fffaf0] px-4 text-[15px] font-bold text-[#432318] shadow-sm hover:bg-orange-50" onClick={() => setScreen("parent")}>
                <span className="flex items-center gap-3"><span className="text-[25px]">👨‍👩‍👧</span>{t("Я родитель", "I’m a parent")}</span>
                <ArrowRight className="h-5 w-5 text-orange-500" />
              </Button>
              <Button size="lg" className="h-[62px] w-full justify-between rounded-2xl border-0 bg-gradient-to-r from-[#ff713f] to-[#ff572d] px-4 text-[15px] font-bold text-white shadow-[0_7px_16px_rgba(255,103,55,0.2)] hover:from-[#f96535] hover:to-[#ed4e28]" onClick={() => navigate("/join")}>
                <span className="flex items-center gap-3"><span className="text-[25px]">🧒</span>{t("Я ребёнок", "I’m a child")}</span>
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button size="lg" variant="outline" className="h-[68px] w-full justify-between rounded-2xl border border-teal-200 bg-gradient-to-r from-[#e2fbf5] to-[#c8f3eb] px-4 text-left text-[#24524b] shadow-sm hover:from-[#d5f8f0] hover:to-[#b9eee3]" onClick={handleFreeTrial}>
                <span className="flex items-center gap-3"><span className="text-[25px]">🎁</span><span className="flex flex-col items-start"><span className="text-[15px] font-bold">{t("Попробовать бесплатно", "Try for free")}</span><span className="text-[11px] font-normal text-[#64847e]">{t("Уроки без регистрации", "Lessons without signing up")}</span></span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-emerald-600" />
              </Button>
            </div>
            <div className="space-y-2.5 pt-4 text-center">
              <a href="https://umnilisenok.lovable.app/privacy.html" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[11px] text-[#76665d] underline decoration-orange-200 underline-offset-4 hover:text-orange-700"><ShieldCheck className="h-3.5 w-3.5" />{t("Политика конфиденциальности", "Privacy Policy")}</a>
              {!Capacitor.isNativePlatform() && <nav aria-label={t("Информация для родителей", "Parent information")} className="flex flex-wrap justify-center gap-x-2.5 gap-y-1.5 text-[10px] text-[#76665d]">
                <a href="/pricing.html" className="underline underline-offset-4">{t("Тарифы и доступ", "Pricing and access")}</a><a href="/terms.html" className="underline underline-offset-4">{t("Условия использования", "Terms of use")}</a><a href="/refunds.html" className="underline underline-offset-4">{t("Возврат средств", "Refund policy")}</a><a href="mailto:masterklick1@gmail.com" className="underline underline-offset-4">{t("Поддержка", "Support")}</a>
              </nav>}
            </div>
          </div>
          <div aria-hidden="true" className="relative h-7 overflow-hidden bg-gradient-to-r from-lime-100 via-emerald-50 to-lime-100">
            <div className="absolute -bottom-5 left-5 h-12 w-20 rounded-full bg-emerald-200/70 blur-sm" /><div className="absolute -bottom-6 right-5 h-14 w-24 rounded-full bg-lime-200/80 blur-sm" />
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-scene relative flex min-h-screen items-center justify-center overflow-hidden px-3 py-5 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"><div className="absolute -left-20 top-20 h-64 w-64 rounded-full bg-orange-200/50 blur-3xl" /><div className="absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-emerald-100/80 blur-3xl" /></div>
      <section className="auth-parent-scene relative z-10 w-full max-w-[560px] overflow-hidden rounded-[30px] border border-white/90 bg-gradient-to-b from-[#fffaf2] via-[#fffdf9] to-[#f5ffe9] shadow-[0_22px_65px_rgba(126,79,39,0.16)]">
        <header className="relative flex items-start justify-between gap-3 px-5 pb-0 pt-5 sm:px-8">
          <div className="min-w-0"><div className="text-[27px] font-black leading-[0.95] tracking-[-1.5px] text-[#4b2517] sm:text-[32px]"><span className="text-[#f47720]">У</span>мный<span className="ml-1 text-[#79a83c]">✦</span><br />Лисёнок<span className="text-[#f47720]">К</span></div><p className="mt-2 text-xs font-medium leading-snug text-[#65564d] sm:text-sm">{t("Развивающее приложение для детей", "Learning and play for children")}</p></div>
          <div className="shrink-0 scale-[0.82] origin-top-right sm:scale-90"><LanguageSwitcher /></div>
        </header>
        <div aria-hidden="true" className="relative -mt-1 flex h-[172px] items-end justify-center overflow-hidden sm:h-[200px]">
          <div className="absolute bottom-0 h-16 w-full rounded-[50%] bg-gradient-to-r from-[#d9eea9] via-[#f2f7c9] to-[#c9e99a]" />
          <div className="relative z-10 translate-y-3"><AnimatedFox size={245} /></div>
        </div>
        <div className="relative mx-3 -mt-1 rounded-[26px] border border-white bg-white/95 px-4 pb-5 pt-5 shadow-[0_12px_32px_rgba(133,88,49,0.10)] sm:mx-6 sm:px-8 sm:pb-6">
          <div className="mb-4 text-center"><div className="mb-2 text-[38px] leading-none">👨‍👩‍👧</div><CardTitle className="text-[25px] font-extrabold tracking-tight text-[#432318] sm:text-[29px]">{isSignUp ? t("Регистрация родителя", "Parent registration") : t("Вход для родителей", "Parent sign in")}</CardTitle><CardDescription className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#76665d] sm:text-base">{isSignUp ? t("Создайте аккаунт, чтобы управлять обучением и прогрессом ребёнка.", "Create an account to manage your child’s learning and progress.") : t("Войдите в свой аккаунт, чтобы управлять обучением и прогрессом ребёнка.", "Sign in to manage your child’s learning and progress.")}</CardDescription></div>
          <form onSubmit={handleSubmit} className="space-y-3">
            {isSignUp && <div className="space-y-1.5"><Label htmlFor="firstName" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Ваше имя", "Your name")}</Label><div className="relative"><Users className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" /><Input id="firstName" type="text" placeholder={t("Введите имя", "Enter your name")} value={firstName} onChange={(e) => setFirstName(e.target.value)} required className="h-12 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100" /></div>{errors.firstName && <p className="pl-1 text-sm text-destructive">{errors.firstName}</p>}</div>}
            <div className="space-y-1.5"><Label htmlFor="email" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Электронная почта", "Email address")}</Label><div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" /><Input id="email" type="email" placeholder="example@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-12 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100" /></div>{errors.email && <p className="pl-1 text-sm text-destructive">{errors.email}</p>}</div>
            <div className="space-y-1.5"><Label htmlFor="password" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Пароль", "Password")}</Label><div className="relative"><LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" /><Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-12 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 pr-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100" /><button type="button" aria-label={showPassword ? t("Скрыть пароль", "Hide password") : t("Показать пароль", "Show password")} onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#95877e] hover:bg-orange-50 hover:text-orange-600">{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div>{errors.password && <p className="pl-1 text-sm text-destructive">{errors.password}</p>}</div>
            {isSignUp && <div className="space-y-1"><div className="flex items-start gap-2 px-1 pt-2"><input type="checkbox" id="policy" checked={acceptedPolicy} onChange={(e) => setAcceptedPolicy(e.target.checked)} className="mt-1 h-4 w-4 cursor-pointer rounded border-gray-300 text-primary focus:ring-primary" /><Label htmlFor="policy" className="cursor-pointer text-xs leading-normal text-[#76665d]">{t("Я принимаю", "I accept the")}{" "}<a href="https://umnilisenok.lovable.app/privacy.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-600 underline underline-offset-2">{t("Политику конфиденциальности", "Privacy Policy")}</a></Label></div>{errors.policy && <p className="text-sm text-destructive">{errors.policy}</p>}</div>}
            {errors.form && <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{errors.form}</div>}
            <Button type="submit" className="mt-2 h-13 w-full rounded-2xl bg-gradient-to-r from-[#ff762e] to-[#f4511e] text-base font-bold text-white shadow-[0_9px_20px_rgba(244,100,39,0.22)] transition-all hover:-translate-y-0.5 hover:from-[#f56627] hover:to-[#e94b1b]" disabled={isLoading || (isSignUp && !acceptedPolicy)}>{isLoading ? t("Загрузка...", "Loading…") : isSignUp ? t("Зарегистрироваться", "Create account") : t("Войти", "Sign in")}{!isLoading && <ArrowRight className="ml-2 h-5 w-5" />}</Button>
          </form>
          <div className="mt-4 space-y-2.5 text-center">
            {!isSignUp && <button type="button" onClick={() => { setErrors({}); setResetSent(false); setScreen("reset"); }} className="block w-full text-sm font-semibold text-orange-600 underline decoration-orange-200 underline-offset-4 hover:text-orange-800">{t("Забыли пароль?", "Forgot your password?")}</button>}
            <button type="button" onClick={() => { setErrors({}); setIsSignUp(!isSignUp); }} className="text-sm text-[#76665d] hover:text-orange-700">{isSignUp ? t("Уже есть аккаунт? Войти", "Already have an account? Sign in") : t("Нет аккаунта?", "New here?")}{" "}<span className="font-semibold text-orange-600 underline decoration-orange-200 underline-offset-4">{isSignUp ? "" : t("Регистрация", "Sign up")}</span></button>
            <button type="button" onClick={() => setScreen("choose")} className="block w-full text-sm text-[#8b7b70] hover:text-orange-700">{t("← Назад", "← Back")}</button>
          </div>
        </div>
        <div aria-hidden="true" className="relative h-7 overflow-hidden bg-gradient-to-r from-lime-100 via-emerald-50 to-lime-100"><div className="absolute -bottom-6 left-5 h-12 w-24 rounded-full bg-emerald-200/70 blur-sm" /><div className="absolute -bottom-6 right-8 h-12 w-24 rounded-full bg-lime-200/80 blur-sm" /></div>
      </section>
    </main>
  );


}
