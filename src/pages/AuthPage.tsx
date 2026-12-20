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
import { Users, Baby, Sparkles, Mail, LockKeyhole, Eye, EyeOff, ArrowRight, ShieldCheck, BookOpen, Pencil } from "lucide-react";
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
      <main className="auth-scene relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 top-24 h-56 w-56 rounded-full bg-orange-200/40 blur-3xl" />
          <div className="absolute -right-16 bottom-12 h-64 w-64 rounded-full bg-emerald-100/70 blur-3xl" />
          <div className="absolute left-[9%] top-[18%] text-3xl text-amber-400/80">✦</div>
          <div className="absolute right-[12%] top-[28%] text-2xl text-amber-400/70">✦</div>
        </div>
        <Card className="auth-shell relative z-10 w-full max-w-md overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 shadow-[0_24px_70px_rgba(139,83,36,0.16)] backdrop-blur-sm">
          <CardHeader className="relative items-center px-6 pb-3 pt-6 text-center sm:px-8">
            <div className="absolute right-5 top-5">
              <LanguageSwitcher />
            </div>
            <div className="mb-1 mt-10 flex items-center justify-center gap-2">
              <AnimatedFox size={132} />
            </div>
            <CardTitle className="text-3xl font-extrabold tracking-tight text-[#432318]">
              {t("Умный Лисёнок", "Clever Little Fox")}
            </CardTitle>
            <CardDescription className="mt-1 text-base text-[#76665d]">
              {t("Привет! Кто заходит в приложение?", "Hi! Who’s using the app?")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-6 pb-7 sm:px-8">
            <Button
              size="lg"
              variant="outline"
              className="auth-choice auth-choice-parent h-[76px] w-full justify-between rounded-2xl border border-orange-100 bg-[#fffaf0] px-5 text-base font-semibold text-[#432318] shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-300 hover:bg-orange-50"
              onClick={() => setScreen("parent")}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-2xl">👨‍👩‍👧</span>
                {t("Я родитель", "I’m a parent")}
              </span>
              <ArrowRight className="h-5 w-5 text-orange-500" />
            </Button>
            <Button
              size="lg"
              className="auth-choice h-[76px] w-full justify-between rounded-2xl border-0 bg-gradient-to-r from-[#ff713f] to-[#ff572d] px-5 text-base font-semibold text-white shadow-[0_8px_18px_rgba(255,103,55,0.22)] transition-all hover:-translate-y-0.5 hover:from-[#f96535] hover:to-[#ed4e28]"
              onClick={() => navigate("/join")}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-2xl">🧒</span>
                {t("Я ребёнок", "I’m a child")}
              </span>
              <ArrowRight className="h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="auth-choice h-[82px] w-full justify-between rounded-2xl border border-teal-200 bg-gradient-to-r from-[#e2fbf5] to-[#c8f3eb] px-5 text-left text-[#24524b] shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:from-[#d5f8f0] hover:to-[#b9eee3]"
              onClick={handleFreeTrial}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/75 text-2xl">🎁</span>
                <span className="flex min-w-0 flex-col items-start">
                  <span className="text-base font-bold">{t("Попробовать бесплатно", "Try for free")}</span>
                  <span className="mt-0.5 text-xs font-normal text-[#64847e]">{t("Уроки без регистрации", "Lessons without signing up")}</span>
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-emerald-600" />
            </Button>
            <div className="space-y-3 pt-3 text-center">
              <a
                href="https://umnilisenok.lovable.app/privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#76665d] underline decoration-orange-200 underline-offset-4 transition-colors hover:text-orange-700"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t("Политика конфиденциальности", "Privacy Policy")}
              </a>
              {!Capacitor.isNativePlatform() && (
                <nav aria-label={t("Информация для родителей", "Parent information")} className="flex flex-wrap justify-center gap-x-3 gap-y-2 text-xs text-[#76665d]">
                  <a href="/pricing.html" className="underline decoration-orange-200 underline-offset-4 hover:text-orange-700">{t("Тарифы и доступ", "Pricing and access")}</a>
                  <a href="/terms.html" className="underline decoration-orange-200 underline-offset-4 hover:text-orange-700">{t("Условия использования", "Terms of use")}</a>
                  <a href="/refunds.html" className="underline decoration-orange-200 underline-offset-4 hover:text-orange-700">{t("Возврат средств", "Refund policy")}</a>
                  <a href="mailto:masterklick1@gmail.com" className="underline decoration-orange-200 underline-offset-4 hover:text-orange-700">{t("Поддержка", "Support")}</a>
                </nav>
              )}
            </div>
          </CardContent>
          <div aria-hidden="true" className="auth-bottom-landscape relative h-5 overflow-hidden bg-gradient-to-r from-lime-100 via-emerald-50 to-lime-100">
            <div className="absolute -bottom-5 left-4 h-12 w-20 rounded-full bg-emerald-200/70 blur-sm" />
            <div className="absolute -bottom-6 right-5 h-14 w-24 rounded-full bg-lime-200/80 blur-sm" />
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="auth-scene relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-6 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 top-24 h-56 w-56 rounded-full bg-orange-200/40 blur-3xl" />
        <div className="absolute -right-16 bottom-12 h-64 w-64 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="absolute left-[8%] top-[16%] text-3xl text-amber-400/80">✦</div>
        <div className="absolute right-[10%] top-[24%] text-2xl text-amber-400/70">✦</div>
      </div>
      <Card className="auth-shell relative z-10 my-auto w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 shadow-[0_24px_70px_rgba(139,83,36,0.17)] backdrop-blur-sm">
        <CardHeader className="relative items-center px-6 pb-2 pt-5 text-center sm:px-10">
          <div className="absolute right-5 top-5">
            <LanguageSwitcher />
          </div>
          <div className="mb-0 mt-8 flex items-center justify-center gap-2">
            <AnimatedFox size={150} />
          </div>
          <CardTitle className="text-2xl font-extrabold tracking-tight text-[#432318] sm:text-3xl">
            {isSignUp ? t("Регистрация родителя", "Parent registration") : t("Вход для родителей", "Parent sign in")}
          </CardTitle>
          <CardDescription className="mt-2 max-w-lg text-sm leading-relaxed text-[#76665d] sm:text-base">
            {isSignUp
              ? t("Создайте аккаунт, чтобы управлять обучением и прогрессом ребёнка.", "Create an account to manage your child’s learning and progress.")
              : t("Войдите в свой аккаунт, чтобы управлять обучением и прогрессом ребёнка.", "Sign in to manage your child’s learning and progress.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-7 pt-4 sm:px-10">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignUp && (
              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Ваше имя", "Your name")}</Label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" />
                  <Input
                    id="firstName"
                    type="text"
                    placeholder={t("Введите имя", "Enter your name")}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="h-14 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100"
                  />
                </div>
                {errors.firstName && <p className="pl-1 text-sm text-destructive">{errors.firstName}</p>}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Электронная почта", "Email address")}</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-14 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100"
                />
              </div>
              {errors.email && <p className="pl-1 text-sm text-destructive">{errors.email}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="pl-1 text-sm font-semibold text-[#5a4438]">{t("Пароль", "Password")}</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#a18d80]" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-14 rounded-2xl border-2 border-[#eee3d9] bg-[#fffdfa] pl-12 pr-12 text-base shadow-none placeholder:text-[#a99d95] focus-visible:border-orange-300 focus-visible:ring-orange-100"
                />
                <button
                  type="button"
                  aria-label={showPassword ? t("Скрыть пароль", "Hide password") : t("Показать пароль", "Show password")}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-[#95877e] transition-colors hover:bg-orange-50 hover:text-orange-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && <p className="pl-1 text-sm text-destructive">{errors.password}</p>}
            </div>

            {isSignUp && (
              <div className="space-y-1">
                <div className="flex items-start gap-2 px-1 pt-2">
                  <input
                    type="checkbox"
                    id="policy"
                    checked={acceptedPolicy}
                    onChange={(e) => setAcceptedPolicy(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                  />
                  <Label htmlFor="policy" className="cursor-pointer text-xs leading-normal text-[#76665d]">
                    {t("Я принимаю", "I accept the")}{" "}
                    <a href="https://umnilisenok.lovable.app/privacy.html" target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-600 underline underline-offset-2">
                      {t("Политику конфиденциальности", "Privacy Policy")}
                    </a>
                  </Label>
                </div>
                {errors.policy && <p className="text-sm text-destructive">{errors.policy}</p>}
              </div>
            )}

            {errors.form && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {errors.form}
              </div>
            )}

            <Button
              type="submit"
              className="mt-2 h-14 w-full rounded-2xl bg-gradient-to-r from-[#ff762e] to-[#f4511e] text-base font-bold text-white shadow-[0_9px_20px_rgba(244,100,39,0.22)] transition-all hover:-translate-y-0.5 hover:from-[#f56627] hover:to-[#e94b1b]"
              disabled={isLoading || (isSignUp && !acceptedPolicy)}
            >
              {isLoading ? t("Загрузка...", "Loading…") : isSignUp ? t("Зарегистрироваться", "Create account") : t("Войти", "Sign in")}
              {!isLoading && <ArrowRight className="ml-2 h-5 w-5" />}
            </Button>
          </form>
          <div className="mt-5 space-y-3 text-center">
            {!isSignUp && (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setResetSent(false);
                  setScreen("reset");
                }}
                className="block w-full text-sm font-semibold text-orange-600 underline decoration-orange-200 underline-offset-4 transition-colors hover:text-orange-800"
              >
                {t("Забыли пароль?", "Forgot your password?")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setErrors({});
                setIsSignUp(!isSignUp);
              }}
              className="text-sm text-[#76665d] transition-colors hover:text-orange-700"
            >
              {isSignUp ? t("Уже есть аккаунт? Войти", "Already have an account? Sign in") : t("Нет аккаунта?", "New here?")}{" "}
              <span className="font-semibold text-orange-600 underline decoration-orange-200 underline-offset-4">
                {isSignUp ? "" : t("Регистрация", "Sign up")}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setScreen("choose")}
              className="block w-full text-sm text-[#8b7b70] transition-colors hover:text-orange-700"
            >
              {t("← Назад", "← Back")}
            </button>
          </div>
        </CardContent>
        <div aria-hidden="true" className="auth-bottom-landscape relative h-4 overflow-hidden bg-gradient-to-r from-lime-100 via-emerald-50 to-lime-100">
          <div className="absolute -bottom-6 left-5 h-12 w-24 rounded-full bg-emerald-200/70 blur-sm" />
          <div className="absolute -bottom-6 right-8 h-12 w-24 rounded-full bg-lime-200/80 blur-sm" />
        </div>
      </Card>
    </main>
  );

}
