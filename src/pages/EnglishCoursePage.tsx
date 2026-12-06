import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { SchoolModeGuard } from "@/components/child/SchoolModeGuard";
import { EnglishCourse } from "@/components/english/EnglishCourse";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function EnglishCoursePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();
  const learner = user ? `${user.id}:${sessionStorage.getItem("activeChildId") || user.id}` : null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/5 p-4 pb-20">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/english")}
            aria-label={t("Назад к английскому", "Back to English")}
            className="rounded-full bg-white shadow-sm"
          >
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-black text-indigo-600">English</h1>
            <p className="text-sm text-muted-foreground">
              {t("255 уроков · 49 тем: слова, диалоги, истории и грамматика", "255 lessons · 49 topics: words, dialogues, stories and grammar")}
            </p>
          </div>
        </header>

        {learner && (
          <SchoolModeGuard>
            <EnglishCourse key={learner} learner={learner} />
          </SchoolModeGuard>
        )}
      </div>
    </main>
  );
}
