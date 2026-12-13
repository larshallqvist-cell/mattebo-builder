import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useStudioPresentations } from "@/hooks/useStudio";
import StudioLibrary, { studioPath } from "@/components/studio/StudioLibrary";
import StudioViewer from "@/components/studio/StudioViewer";
import { Button } from "@/components/ui/button";

const intParam = (v: string | null, min: number, max: number) => {
  const n = v == null ? NaN : Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

/**
 * Mattebo Studio – teacher-only walkthroughs. The gate waits for sign-in and
 * access status, and the student-view preview is turned away like a student.
 * The database rules are what actually protect the lessons.
 */
const Studio = () => {
  const { user, isAdmin, accessStatus, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const allowed = Boolean(user) && accessStatus === "approved" && isAdmin;
  const { data: all, isLoading } = useStudioPresentations(allowed);

  if (loading || accessStatus === "loading" || (user && accessStatus === null)) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Laddar…</p>
      </div>
    );
  }
  if (!allowed) return <Navigate to="/" replace />;

  const grade = intParam(params.get("grade"), 6, 9) ?? 6;
  const chapter = intParam(params.get("chapter"), 1, 20) ?? 1;
  const section = intParam(params.get("section"), 1, 12);
  const lessonParam = intParam(params.get("lesson"), 1, 3);
  const lesson = lessonParam === 1 || lessonParam === 3 ? lessonParam : null;
  const libraryPath = studioPath(grade, chapter);

  if (section && lesson) {
    if (isLoading) {
      return (
        <div className="flex h-screen items-center justify-center bg-background">
          <p className="text-muted-foreground">Hämtar genomgången…</p>
        </div>
      );
    }
    const found = all?.find((p) => p.grade === grade && p.chapter === chapter && p.section === section && p.lesson === lesson);
    if (found) return <StudioViewer key={found.id} presentation={found} backTo={libraryPath} />;
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <p className="text-lg text-foreground">Det finns ingen genomgång för Åk {grade} · {chapter}.{section} · Lektion {lesson} än.</p>
        <Button asChild><Link to={libraryPath}>Till biblioteket</Link></Button>
      </div>
    );
  }

  return <StudioLibrary grade={grade} chapter={chapter} onSelect={(g, c) => setParams({ grade: String(g), chapter: String(c) })} />;
};

export default Studio;
