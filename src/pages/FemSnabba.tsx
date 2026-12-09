import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import ExerciseShell from "@/components/exercise/ExerciseShell";
import FemSnabbaQuestion from "@/components/FemSnabbaQuestion";
import FemSnabbaTeacher from "@/components/FemSnabbaTeacher";
import { femAction, useFemSnabba } from "@/hooks/useFemSnabba";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useGameVisibility } from "@/hooks/useGameVisibility";
import { femsnabbaAvailable } from "@/lib/gameVisibility";
import { complete, type Answer, type Marking, type Submission } from "@/lib/femSnabba";

const TITLE = "Fem snabba";

/** The student's five questions, one at a time, with a clear submit at the end. */
const FemSnabba = () => {
  const { user, isAdmin, accessStatus } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedGrade = Number(searchParams.get("grade"));
  const teacherGrade = [6, 7, 8, 9].includes(requestedGrade) ? requestedGrade : 6;
  const [ownGrade, setOwnGrade] = useState<number | null | undefined>(undefined);
  const visibility = useGameVisibility(ownGrade && ownGrade >= 6 ? ownGrade : null);
  const { rounds, responses, loading, error, reload } = useFemSnabba(ownGrade ?? null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [marking, setMarking] = useState<Marking[] | null>(null);
  const startRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { document.title = `${TITLE} · Mattebo`; }, []);
  useEffect(() => {
    if (!user) return;
    void supabase.from("profiles").select("class_grade").eq("id", user.id).maybeSingle().then(({ data }) => setOwnGrade(data?.class_grade ?? null));
  }, [user]);

  const active = rounds.find((r) => r.is_open) ?? null;
  const closed = rounds.find((r) => !r.is_open && responses.some((x) => x.round_id === r.id)) ?? null;
  // Elevens senaste svar: i den öppna omgången, annars i den senast stängda, så att resultatet alltid går att läsa.
  const own = responses.find((r) => r.round_id === active?.id) ?? (closed ? responses.find((r) => r.round_id === closed.id) : null);

  useEffect(() => {
    setIndex(0); setAnswers([]); setMessage(""); setMarking(null);
  }, [active?.id]);

  useEffect(() => { startRef.current?.focus(); }, [index, active?.id]);

  if (accessStatus !== "approved" || ownGrade === undefined || (ownGrade !== null && ownGrade >= 6 && !visibility.loaded)) {
    return <ExerciseShell title={TITLE}><p className="py-16 text-center text-sm text-muted-foreground">Laddar …</p></ExerciseShell>;
  }
  if (isAdmin) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="exercise-card mt-4 rounded-3xl p-4 sm:p-6">
          <FemSnabbaTeacher key={teacherGrade} initialGrade={teacherGrade} />
        </section>
      </ExerciseShell>
    );
  }
  if (!femsnabbaAvailable(ownGrade, isAdmin, visibility.rows)) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="exercise-card mt-6 rounded-3xl p-6 text-center">
          <p className="font-semibold">Fem snabba är inte öppen för din klass just nu.</p>
          <p className="mt-1 text-sm text-muted-foreground">Din lärare startar den när det är dags.</p>
        </section>
      </ExerciseShell>
    );
  }

  const submit = async () => {
    if (!active || busy) return;
    if (!active.questions.every((q, i) => complete(q, answers[i] ?? (q.kind === "match" ? [] : "")))) {
      setMessage("Svara på alla fem frågor innan du lämnar in.");
      return;
    }
    setBusy(true); setMessage("");
    try {
      await femAction<{ response: Submission }>({ action: "submit", round_id: active.id, answers });
      await reload();
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : "Något gick fel. Försök igen.");
    } finally {
      setBusy(false);
    }
  };

  const showSolutions = async () => {
    if (!closed) return;
    if (marking) { setMarking(null); return; }
    setBusy(true); setMessage("");
    try {
      const { marking: facit } = await femAction<{ marking: Marking[] }>({ action: "solutions", round_id: closed.id });
      setMarking(facit);
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : "Facit kunde inte hämtas just nu.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ExerciseShell title={TITLE}><p className="py-16 text-center text-sm text-muted-foreground">Laddar …</p></ExerciseShell>;
  if (error) return <ExerciseShell title={TITLE}><p role="alert" className="py-16 text-center text-sm font-semibold text-coral">{error}</p></ExerciseShell>;

  const finishedRound = own ? rounds.find((r) => r.id === own.round_id) ?? null : null;
  if (own && finishedRound) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="exercise-card mt-4 rounded-3xl p-6">
          <h1 className="font-orbitron text-xl font-bold text-foreground">{finishedRound.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dina svar är sparade · {own.score} av {own.total} rätt. De fyra första rättas direkt, din förklaring läser din lärare.
          </p>
          {own.teacher_note && (
            <p className="mt-3 rounded-2xl border border-border bg-secondary/40 p-3 text-sm text-foreground">
              Lärarens kommentar: {own.teacher_note}
            </p>
          )}
          <ul className="mt-4 space-y-2 text-sm">
            {finishedRound.questions.map((q, i) => {
              const ok = own.correct[i];
              return (
                <li key={q.id} className="flex items-start gap-2">
                  {ok === true ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    : ok === false ? <X className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                    : <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                  <span className="min-w-0 text-muted-foreground">
                    <span className="font-semibold text-foreground">{i + 1}. {q.prompt}</span>
                    <br />
                    {Array.isArray(own.answers[i]) ? (own.answers[i] as string[]).join(" · ") : own.answers[i]}
                    {ok === true ? " · rätt" : ok === false ? " · fel" : " · din lärare läser"}
                  </span>
                </li>
              );
            })}
          </ul>
          {closed?.id === finishedRound.id && (
            <Button className="mt-4" variant="outline" disabled={busy} onClick={() => void showSolutions()}>
              {busy ? "Hämtar …" : marking ? "Dölj facit" : "Visa facit"}
            </Button>
          )}
          {marking && (
            <ol className="mt-3 space-y-2 rounded-2xl border border-border bg-secondary/30 p-4 text-sm">
              {finishedRound.questions.map((q, i) => (
                <li key={q.id} className="text-muted-foreground">
                  <span className="font-semibold text-foreground">{i + 1}. {q.prompt}</span>
                  <br />
                  {marking[i]?.answer !== undefined
                    ? `Svar: ${Array.isArray(marking[i].answer) ? (marking[i].answer as string[]).join(" · ") : marking[i].answer}`
                    : "Öppen förklaring"}
                  {marking[i]?.explanation ? ` · ${marking[i].explanation}` : ""}
                </li>
              ))}
            </ol>
          )}
          {message && <p role="alert" className="mt-3 text-sm font-semibold text-coral">{message}</p>}
        </section>
      </ExerciseShell>
    );
  }

  if (!active) {
    return (
      <ExerciseShell title={TITLE}>
        <section className="exercise-card mt-6 rounded-3xl p-6 text-center">
          <p className="font-semibold">Ingen omgång är öppen just nu.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Din lärare startar Fem snabba i början eller slutet av lektionen. Den här sidan uppdateras av sig själv.
          </p>
        </section>
      </ExerciseShell>
    );
  }

  const question = active.questions[index];
  const answered = active.questions.filter((q, i) => complete(q, answers[i] ?? (q.kind === "match" ? [] : ""))).length;

  return (
    <ExerciseShell title={TITLE} progress={{ value: index, total: active.questions.length }}>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => { setIndex(0); setAnswers([]); setMessage(""); }}>
          <ArrowLeft className="mr-1 h-4 w-4" /> Börja om
        </Button>
        <span className="text-sm font-semibold text-muted-foreground">{active.title} · Åk {active.grade}</span>
      </div>

      <section className="exercise-card mt-3 rounded-3xl p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Fråga {index + 1} av {active.questions.length}</p>
        <div className="mt-3 outline-none" ref={startRef} tabIndex={-1}>
          <FemSnabbaQuestion
            question={question}
            answer={answers[index] ?? (question.kind === "match" ? [] : "")}
            onChange={(a) => setAnswers((prev) => { const next = [...prev]; next[index] = a; return next; })}
          />
        </div>

        {message && <p role="alert" className="mt-3 text-sm font-semibold text-coral">{message}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Föregående
          </Button>
          {index < active.questions.length - 1 ? (
            <Button disabled={!complete(question, answers[index] ?? (question.kind === "match" ? [] : ""))} onClick={() => setIndex((i) => i + 1)}>
              Nästa <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button disabled={busy || answered < active.questions.length} onClick={() => void submit()}>
              {busy ? "Skickar …" : "Lämna in"}
            </Button>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{answered} av {active.questions.length} frågor besvarade.</p>
      </section>
    </ExerciseShell>
  );
};

export default FemSnabba;
