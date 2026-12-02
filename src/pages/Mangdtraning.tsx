import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import ExerciseShell from "@/components/exercise/ExerciseShell";
import { Feedback, useExerciseSound } from "@/components/exercise/ExerciseParts";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { gameAction } from "@/lib/exerciseTasks";
import { useGameVisibility } from "@/hooks/useGameVisibility";
import { mangdtraningAvailable } from "@/lib/gameVisibility";
import { MODULES, type AreaSummary, type PublicPart, type PublicTask } from "@/lib/mangdtraning";
import { cn } from "@/lib/utils";

const MOD = MODULES[0];
const TITLE = MOD.title;
type Question = { index: number; total: number; task: PublicTask | null };
type Result = { status: "correct" | "wrong" | "form" | "invalid"; message?: string; facit?: string; hint?: string; areas?: Record<string, AreaSummary>; next?: Question };

const PLACEHOLDER: Record<string, string> = { mixed: "t.ex. 2 3/4", fraction: "t.ex. 11/4", integer: "heltal", any: "ditt svar" };
const placeholder = (p: PublicPart) => p.kind === "frac" ? PLACEHOLDER[p.form] : p.kind === "num" && p.needsUnit ? "t.ex. 5 % eller 5 procentenheter" : "ditt svar";
const empty = (s: AreaSummary | undefined): AreaSummary => s ?? { done: 0, correct: 0, total: 60, attempt: 0, finished: false, updatedAt: null };

const Mangdtraning = () => {
  const { user, isAdmin } = useAuth();
  const [ownGrade, setOwnGrade] = useState<number | null | undefined>(undefined);
  const visibility = useGameVisibility(ownGrade && ownGrade >= 6 ? ownGrade : null);
  const [areas, setAreas] = useState<Record<string, AreaSummary> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [area, setArea] = useState<string | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const sound = useExerciseSound();
  const firstInput = useRef<HTMLInputElement | null>(null);
  const nextBtn = useRef<HTMLButtonElement | null>(null);

  useEffect(() => { document.title = `${TITLE} · Mattebo`; }, []);
  useEffect(() => {
    if (!user) return;
    void supabase.from("profiles").select("class_grade").eq("id", user.id).maybeSingle().then(({ data }) => setOwnGrade(data?.class_grade ?? null));
    void gameAction<{ areas: Record<string, AreaSummary> }>("mangd", "state", { module: MOD.key }).then((r) => {
      if (r) setAreas(r.areas); else setLoadError(true);
    });
  }, [user]);
  useEffect(() => {
    if (result && result.status !== "form" && result.status !== "invalid") nextBtn.current?.focus();
    else firstInput.current?.focus();
  }, [result, question]);

  const open = async (key: string) => {
    setBusy(true); setSaveError(false);
    const q = await gameAction<Question>("mangd", "question", { module: MOD.key, area: key });
    setBusy(false);
    if (!q) { setSaveError(true); return; }
    setArea(key); setQuestion(q); setAnswers(q.task ? q.task.parts.map(() => "") : []); setResult(null);
  };
  const submit = async () => {
    if (!area || !question?.task || busy) return;
    setBusy(true); setSaveError(false);
    const r = await gameAction<Result>("mangd", "answer", { module: MOD.key, area, index: question.index, answers });
    setBusy(false);
    if (!r) { setSaveError(true); return; }
    setResult(r);
    if (r.areas) setAreas(r.areas);
    if (r.status === "correct" || r.status === "wrong") sound.play(r.status === "correct");
  };
  const next = () => {
    if (!result?.next) return;
    setQuestion(result.next); setAnswers(result.next.task ? result.next.task.parts.map(() => "") : []); setResult(null);
  };
  const reset = async () => {
    if (!area) return;
    setBusy(true);
    const r = await gameAction<Question & { areas: Record<string, AreaSummary> }>("mangd", "reset", { module: MOD.key, area });
    setBusy(false); setConfirmReset(false);
    if (!r) { setSaveError(true); return; }
    setAreas(r.areas); setQuestion(r); setAnswers(r.task ? r.task.parts.map(() => "") : []); setResult(null);
  };

  if (!isAdmin && user && (ownGrade === undefined || !visibility.loaded)) {
    return <ExerciseShell title={TITLE}><p className="py-16 text-center text-sm text-muted-foreground">Laddar …</p></ExerciseShell>;
  }
  if (!mangdtraningAvailable(ownGrade, isAdmin, visibility.rows)) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="exercise-card mt-6 rounded-3xl p-6 text-center">
          <p className="font-semibold">Mängdträningen är inte öppen för din klass just nu.</p>
          <p className="mt-1 text-sm text-muted-foreground">Din lärare öppnar den när det är dags.</p>
        </section>
      </ExerciseShell>
    );
  }

  const areaInfo = MOD.areas.find((a) => a.key === area);
  const sum = area ? empty(areas?.[area]) : null;
  const graded = result && (result.status === "correct" || result.status === "wrong");
  const errorNote = saveError && <p role="alert" className="mt-3 text-sm font-semibold text-coral">Det gick inte att nå servern. Försök igen om en stund.</p>;

  if (!area || !areaInfo || !question || !sum) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="mt-4 space-y-4">
          <div>
            <h1 className="font-orbitron text-2xl font-bold text-foreground">{TITLE}</h1>
            <p className="mt-1 text-muted-foreground">Fyra områden med 60 uppgifter var. Svaren rättas direkt och ditt resultat sparas, så du kan pausa och fortsätta senare.</p>
          </div>
          {loadError && <p role="alert" className="text-sm font-semibold text-coral">Det gick inte att hämta dina resultat. Ladda om sidan.</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {MOD.areas.map((a, i) => {
              const s = empty(areas?.[a.key]);
              const pct = Math.round((s.done / s.total) * 100);
              return (
                <li key={a.key}>
                  <button type="button" onClick={() => void open(a.key)} disabled={busy || !areas}
                    className="exercise-card flex h-full w-full flex-col gap-2 rounded-3xl p-5 text-left transition-transform hover:-translate-y-0.5 disabled:opacity-60">
                    <span className="text-xs font-bold uppercase tracking-widest text-primary">Område {i + 1}</span>
                    <span className="text-lg font-bold text-foreground">{a.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {s.done === 0 ? "Inte påbörjat" : s.finished ? `Klart · ${s.correct} av ${s.total} rätt` : `${s.done} av ${s.total} uppgifter · ${s.correct} rätt`}
                    </span>
                    <span className="mt-1 h-2 w-full overflow-hidden rounded-full bg-secondary" aria-hidden>
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      {s.done === 0 ? "Börja" : s.finished ? "Se resultat" : "Fortsätt"} <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {errorNote}
        </section>
      </ExerciseShell>
    );
  }

  const task = question.task;
  return (
    <ExerciseShell title={TITLE} current={areaInfo.short} progress={{ value: question.index, total: question.total, showLabel: !!task }} sound={{ on: sound.on, toggle: sound.toggle }}>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => { setArea(null); setQuestion(null); setResult(null); }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Pausa och välj område
        </Button>
        <span className="text-sm font-semibold text-muted-foreground">{sum.correct} rätt av {sum.done} besvarade</span>
      </div>

      <section className="exercise-card mt-3 rounded-3xl p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">{areaInfo.title}</p>
        {task ? (
          <form onSubmit={(e) => { e.preventDefault(); if (graded) next(); else void submit(); }} className="mt-3 space-y-4">
            <h2 className="text-xl font-bold leading-snug text-foreground sm:text-2xl">{task.q}</h2>
            {task.parts.map((p, i) => {
              const set = (v: string) => { setAnswers((a) => a.map((x, j) => (j === i ? v : x))); if (result?.status === "form" || result?.status === "invalid") setResult(null); };
              if (p.kind === "choice") {
                return (
                  <div key={i} role="group" aria-label={p.label ?? "Välj svar"} className="flex flex-wrap gap-2">
                    {p.options.map((o, k) => (
                      <button key={k} type="button" disabled={!!graded} aria-pressed={answers[i] === String(k)} onClick={() => set(String(k))}
                        className={cn("min-h-[48px] rounded-2xl border px-4 py-2 text-base font-semibold transition-colors",
                          answers[i] === String(k) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50")}>
                        {o}
                      </button>
                    ))}
                  </div>
                );
              }
              const id = `svar-${i}`;
              return (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  {p.label && <label htmlFor={id} className="min-w-[8rem] text-base font-semibold text-foreground">{p.label}</label>}
                  <input id={id} ref={i === 0 ? firstInput : undefined} value={answers[i] ?? ""} onChange={(e) => set(e.target.value)} disabled={!!graded}
                    aria-label={p.label ? undefined : "Ditt svar"} placeholder={placeholder(p)} autoComplete="off" maxLength={40}
                    className="h-12 w-full max-w-[16rem] rounded-2xl border border-border bg-card px-4 text-lg font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/30" />
                  {p.suffix && <span className="text-base font-semibold text-muted-foreground">{p.suffix}</span>}
                </div>
              );
            })}

            {result && (result.status === "form" || result.status === "invalid") && (
              <p role="status" className="rounded-2xl bg-secondary px-4 py-3 font-semibold text-foreground">{result.message}</p>
            )}
            {graded && (
              <Feedback correct={result.status === "correct"}>
                {result.status === "correct" ? <>Snyggt! Svaret är {result.facit}.</> : (
                  <>
                    <p>Rätt svar: <strong>{result.facit}</strong></p>
                    <p className="mt-1 text-sm text-muted-foreground">{result.hint}</p>
                  </>
                )}
              </Feedback>
            )}

            <div className="flex flex-wrap gap-2">
              {graded ? (
                <Button ref={nextBtn} type="submit" size="lg">{result.next?.task ? "Nästa uppgift" : "Se resultat"} <ArrowRight className="ml-1 h-4 w-4" /></Button>
              ) : (
                <Button type="submit" size="lg" disabled={busy || answers.some((a) => !a.trim())}>Svara</Button>
              )}
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden />
            <h2 className="font-orbitron text-2xl font-bold text-foreground">Området är klart!</h2>
            <p className="text-lg text-foreground">Du fick <strong>{sum.correct} av {sum.total}</strong> rätt.</p>
            <p className="text-sm text-muted-foreground">Vill du träna mer kan du börja om. Då ersätts det här resultatet av ditt nya försök.</p>
          </div>
        )}
        {errorNote}
      </section>

      <div className="mt-4 flex justify-end">
        <Button variant="outline" onClick={() => setConfirmReset(true)} disabled={busy || sum.done === 0}>
          <RotateCcw className="mr-1 h-4 w-4" /> Börja om
        </Button>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Börja om {areaInfo.title.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ditt nuvarande resultat ({sum.correct} rätt av {sum.done}) ersätts av ett nytt försök som börjar på uppgift 1. De andra områdena påverkas inte.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void reset(); }}>Börja om</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ExerciseShell>
  );
};

export default Mangdtraning;
