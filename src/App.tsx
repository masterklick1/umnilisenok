import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider, useLanguage } from "@/contexts/LanguageContext";
import { useUserRole } from "@/hooks/useUserRole";
import Index from "./pages/Index";
import MathPage from "./pages/MathPage";
import AlphabetPage from "./pages/AlphabetPage";
import ReadingPage from "./pages/ReadingPage";
import FairyTalesPage from "./pages/FairyTalesPage";
import EnglishPage from "./pages/EnglishPage";
import EnglishCoursePage from "./pages/EnglishCoursePage";
import EnglishAlphabetPage from "./pages/EnglishAlphabetPage";
import EnglishWordsPage from "./pages/EnglishWordsPage";
import EnglishQuizPage from "./pages/EnglishQuizPage";
import EnglishVowelsPage from "./pages/EnglishVowelsPage";
import EnglishMissingPage from "./pages/EnglishMissingPage";
import EnglishWordBuilderPage from "./pages/EnglishWordBuilderPage";
import WorldPage from "./pages/WorldPage";
import CreativityPage from "./pages/CreativityPage";
import SafetyPage from "./pages/SafetyPage";
import VirtualHomePage from "./pages/VirtualHomePage";
import IntellectPage from "./pages/IntellectPage";
import ParentDashboard from "./pages/ParentDashboard";
import GamePage from "./pages/GamePage";
import NotFound from "./pages/NotFound";
import AuthPage from "./pages/AuthPage";
import FreeTrialPage from "./pages/FreeTrialPage";
import JoinPage from "./pages/JoinPage";
import SettingsPage from "./pages/SettingsPage";
import DeleteAccountPage from "./pages/DeleteAccountPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import { ChildPlaceStatusBadge } from "./components/child/ChildPlaceStatusBadge";
import { GameInviteWatcher } from "./components/child/GameInviteWatcher";
import { ScreenTimeGuard } from "./components/child/ScreenTimeGuard";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { TOYS_LESSON_PATH } from "@/lib/toys-lesson";
import { MembershipGate } from '@/components/MembershipGate';

const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const MembershipPage = lazy(() => import("./pages/MembershipPage"));
const SandboxPricingPage = lazy(() => import("./pages/SandboxPricingPage"));
const SandboxBillingPage = lazy(() => import("./pages/SandboxBillingPage"));
const CheckoutWelcomePage = lazy(() => import("./pages/CheckoutPage").then((module) => ({ default: module.CheckoutWelcomePage })));
const PageReaderPage = lazy(() => import("./pages/PageReaderPage"));
const VoiceTeacherPage = lazy(() => import("./pages/VoiceTeacherPage"));
const ToysLessonPage = lazy(() => import("./pages/ToysLessonPage"));

const queryClient = new QueryClient();

function BillingWelcomePage() {
  const location = useLocation();
  const sandbox = new URLSearchParams(location.search).get('billing') === 'sandbox';
  return sandbox ? <SandboxBillingPage /> : <CheckoutWelcomePage />;
}

// Перехват системной кнопки / жеста "Назад" на Android
function AndroidBackButtonHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const listenerPromise = CapApp.addListener("backButton", () => {
      if (location.pathname === "/" || location.pathname === "/auth") {
        CapApp.minimizeApp();
      } else {
        navigate("/", { replace: true });
      }
    });

    return () => {
      listenerPromise.then((handler) => handler.remove());
    };
  }, [location.pathname, navigate]);

  return null;
}

const ChildDeviceServices = lazy(async () => {
  try {
    const mod = await import("./components/child/ChildDeviceServices");
    return { default: mod.ChildDeviceServices };
  } catch (e) {
    return { default: () => null };
  }
});

class NativeServicesBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Silent
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function SafeDeviceServices() {
  const { user, loading: authLoading, isDemo } = useAuth();
  const { loading: roleLoading } = useUserRole();
  const location = useLocation();
  const [mounted, setMounted] = useState(false);

  const isAuthRoute =
    location.pathname.startsWith("/auth") ||
    location.pathname.startsWith("/join") ||
    location.pathname.startsWith("/reset-password") ||
    location.pathname.startsWith("/delete-account");

  const shouldMount = !authLoading && !roleLoading && !!user?.id && !isDemo && !isAuthRoute;

  useEffect(() => {
    if (!shouldMount) {
      setMounted(false);
      return;
    }

    const timer = setTimeout(() => {
      setMounted(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, [shouldMount]);

  if (!shouldMount || !mounted) {
    return null;
  }

  return (
    <NativeServicesBoundary>
      <Suspense fallback={null}>
        <ChildDeviceServices />
      </Suspense>
    </NativeServicesBoundary>
  );
}

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-bounce">🦊</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return <MembershipGate>{children}</MembershipGate>;
};

const ParentOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading: authLoading } = useAuth();
  const { role, loading: roleLoading } = useUserRole();

  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-bounce">🦊</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (role === "child") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

function LoadingScreen({ scanner = false }: { scanner?: boolean }) {
  const { t } = useLanguage();
  return (
    <p className="p-6 text-center" role="status">
      {scanner ? t("Открываем сканер…", "Opening the scanner…") : t("Загружаем урок…", "Loading the lesson…")}
    </p>
  );
}

const AppContent = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AndroidBackButtonHandler />
          {Capacitor.isNativePlatform() && <SafeDeviceServices />}
          <ChildPlaceStatusBadge />
          <GameInviteWatcher />
          <ScreenTimeGuard />
          <Routes>
            {/* Публичные роуты */}
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/free-trial" element={<FreeTrialPage />} />
            <Route path="/checkout" element={<Suspense fallback={<LoadingScreen />}>{import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === 'true' ? <MembershipPage /> : <CheckoutPage />}</Suspense>} />
            <Route path="/membership" element={<Suspense fallback={<LoadingScreen />}><MembershipPage /></Suspense>} />
            <Route path="/welcome" element={<Suspense fallback={<LoadingScreen />}><BillingWelcomePage /></Suspense>} />
            <Route path="/sandbox/pricing" element={<Suspense fallback={<LoadingScreen />}><SandboxPricingPage /></Suspense>} />
            <Route path="/sandbox/billing" element={<Suspense fallback={<LoadingScreen />}><SandboxBillingPage /></Suspense>} />
            <Route path={TOYS_LESSON_PATH} element={
              <Suspense fallback={<LoadingScreen />}>
                <ToysLessonPage />
              </Suspense>
            } />
            <Route path="/join" element={<JoinPage />} />
            <Route path="/delete-account" element={<DeleteAccountPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Страховка от 404: старые ссылки ведут на главную */}
            <Route path="/app" element={<Navigate to="/" replace />} />
            <Route path="/index" element={<Navigate to="/" replace />} />

            {/* Защищенные роуты (для детей и родителей) */}
            <Route path="/voice-lesson" element={
              <ProtectedRoute>
                <Suspense fallback={<LoadingScreen />}>
                  <VoiceTeacherPage />
                </Suspense>
              </ProtectedRoute>
            } />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Index />
                </ProtectedRoute>
              }
            />
            <Route
              path="/math"
              element={
                <ProtectedRoute>
                  <MathPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/alphabet"
              element={
                <ProtectedRoute>
                  <AlphabetPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reading"
              element={
                <ProtectedRoute>
                  <ReadingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tales"
              element={
                <ProtectedRoute>
                  <FairyTalesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tales/read-page"
              element={
                <ProtectedRoute>
                  <Suspense fallback={<LoadingScreen scanner />}>
                    <PageReaderPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            <Route
              path="/english"
              element={
                <ProtectedRoute>
                  <EnglishPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/course"
              element={
                <ProtectedRoute>
                  <EnglishCoursePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/alphabet"
              element={
                <ProtectedRoute>
                  <EnglishAlphabetPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/words"
              element={
                <ProtectedRoute>
                  <EnglishWordsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/builder"
              element={
                <ProtectedRoute>
                  <EnglishWordBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/quiz"
              element={
                <ProtectedRoute>
                  <EnglishQuizPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/vowels"
              element={
                <ProtectedRoute>
                  <EnglishVowelsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/english/missing"
              element={
                <ProtectedRoute>
                  <EnglishMissingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/world"
              element={
                <ProtectedRoute>
                  <WorldPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creativity"
              element={
                <ProtectedRoute>
                  <CreativityPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/safety"
              element={
                <ProtectedRoute>
                  <SafetyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/home"
              element={
                <ProtectedRoute>
                  <VirtualHomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/intellect"
              element={
                <ProtectedRoute>
                  <IntellectPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/games/:id"
              element={
                <ProtectedRoute>
                  <GamePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Только для родителей */}
            <Route
              path="/parent"
              element={
                <ParentOnlyRoute>
                  <ParentDashboard />
                </ParentOnlyRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
