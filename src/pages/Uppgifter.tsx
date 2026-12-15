import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import ExerciseShell from "@/components/exercise/ExerciseShell";
import { Feedback, HintToggle, useExerciseSound } from "@/components/exercise/ExerciseParts";
import MathText from "@/components/uppgiftsfabriken/MathText";
import { useAuth } from "@/contexts/AuthContext";
import { useGameVisibility } from "@/hooks/useGameVisibility";
import { supabase } from "@/integrations/supabase/client";
import { uppgifterAvailable } from "@/lib/gameVisibility";
import { AREAS, GRADES, SUBTOPICS, newSeed, plain, type AreaId, type Level, type Task } from "@/lib/uppgiftsfabriken";
import { RECENT_LIMIT, ROUND_LENGTH, TRAINING_LEVELS, checkAnswer, gradingOf, trainable, trainingTask, type Verdict } from "@/lib/uppgiftsfabriken/training";
import { cn } from "@/lib/utils";

const TITLE = "Uppgiftsfabriken";
const STORAGE_KEY = "mattebo_uppgifter_val";
type Choice = { area: AreaId; subtopic: string; level: Level };
const ALL = "alla";
const loadChoice = (): Choice => {
  const d: Choice = { area: "brak", subtopic: ALL, level: "E" };
  try {
    const o = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Choice> | null;
    if (!o) return d;
    const area = AREAS.some((a) => a.id === o.area) ? o.area! : d.area;
    return {
      area,
      subtopic: SUBTOPICS.some((s) => s.id === o.subtopic && s.area === area) ? o.subtopic! : ALL,
      level: TRAINING_LEVELS.some((l) => l.level === o.level) ? o.level! : d.level,
    };
  } catch { return d; }
};
const chip = (active: boolean, disabled = false) => cn(
  "min-h-[44px] rounded-2xl border px-3.5 py-2 text-left text-sm font-semibold transition-colors",
  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50",
  disabled && "cursor-not-allowed opacity-45 hover:border-border",
);
const Group = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <fieldset>
    <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</legend>
    <div className="flex flex-wrap gap-2">{children}</div>
  </fieldset>
);

/**
 * Student training with the Uppgiftsfabriken tasks: the student picks area,
 * subtopic and level and works through rounds on screen. Tasks are made and
 * corrected in the browser and nothing is saved.
 */
const Uppgifter = () => {
  const { user, isAdmin } = useAuth();
  const [ownGrade, setOwnGrade] = useState<number | null | undefined>(undefined);
  const [pickedGrade, setPickedGrade] = useState(7);
  const hasClass = typeof ownGrade === "number" && ownGrade >= 6 && ownGrade <= 9;
  const grade = hasClass ? (ownGrade as number) : pickedGrade;
  const visibility = useGameVisibility(hasClass ? (ownGrade as number) : null);
  const [choice, setChoice] = useState<Choice>(loadChoice);
  const [phase, setPhase] = useState<"choose" | "play" | "done">("choose");
  const [task, setTask] = useState<Task | null>(null);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [input, setInput] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hint, setHint] = useState(false);
  const recent = useRef<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const sound = useExerciseSound();

  useEffect(() => { document.title = `${TITLE} · Mattebo`; }, []);
  useEffect(() => {
    if (!user) return;
    void supabase.from("profiles").select("class_grade").eq("id", user.id).maybeSingle().then(({ data }) => setOwnGrade(data?.class_grade ?? null));
  }, [user]);
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(choice)); } catch { /* private mode */ } }, [choice]);

  const areaSubs = useMemo(() => SUBTOPICS.filter((s) => s.area === choice.area && s.fromGrade <= grade), [choice.area, grade]);
  const chosen = useMemo(() => (choice.subtopic === ALL ? areaSubs : areaSubs.filter((s) => s.id === choice.subtopic)), [areaSubs, choice.subtopic]);
  const canStart = trainable(chosen, choice.level, grade).length > 0;
  const done = verdict === "correct" || verdict === "wrong";
  const auto = task ? gradingOf(task) === "auto" : false;

  useEffect(() => {
    if (phase !== "play") return;
    if (done) nextRef.current?.focus(); else inputRef.current?.focus();
  }, [phase, task, done]);

  const draw = () => {
    const t = trainingTask(chosen, choice.level, grade, newSeed(), new Set(recent.current));
    if (t) recent.current = [...recent.current, plain(t.text)].slice(-RECENT_LIMIT);
    setTask(t); setInput(""); setVerdict(null); setRevealed(false); setHint(false);
  };
  const start = () => { setIndex(0); setScore(0); setStreak(0); setPhase("play"); draw(); };
  const settle = (ok: boolean) => {
    setVerdict(ok ? "correct" : "wrong");
    if (ok) setScore((s) => s + 1);
    setStreak((s) => (ok ? s + 1 : 0));
    sound.play(ok);
  };
  const submit = () => {
    if (!task || done) return;
    const v = checkAnswer(task, input);
    if (v === "correct" || v === "wrong") settle(v === "correct"); else setVerdict(v);
  };
  const next = () => {
    if (index + 1 >= ROUND_LENGTH) { setPhase("done"); return; }
    setIndex((i) => i + 1); draw();
  };

  if (ownGrade === undefined || (hasClass && !visibility.loaded)) {
    return <ExerciseShell title={TITLE}><p className="text-muted-foreground">Laddar…</p></ExerciseShell>;
  }
  if (!uppgifterAvailable(ownGrade, isAdmin, visibility.rows)) {
    return <ExerciseShell title={TITLE}><div className="exercise-card rounded-3xl p-6"><p className="font-semibold">Uppgiftsfabriken är inte öppen för din klass just nu.</p></div></ExerciseShell>;
  }

  const areaName = AREAS.find((a) => a.id === choice.area)?.name ?? "";
  const levelName = TRAINING_LEVELS.find((l) => l.level === choice.level)?.name ?? "";
  const subName = choice.subtopic === ALL ? "Blandat" : chosen[0]?.name ?? "Blandat";

  return (
    <ExerciseShell title={TITLE} sound={sound} showRobot={phase !== "play" || !hint}
      progress={phase === "play" ? { value: index + (done ? 1 : 0), total: ROUND_LENGTH, showLabel: false } : undefined}>
      {phase === "choose" && (
        <section className="exercise-card exercise-rise space-y-5 rounded-3xl p-5 sm:p-6" aria-labelledby="uppg-valj">
          <div>
            <h1 id="uppg-valj" className="font-orbitron text-2xl font-bold">Vad vill du träna på?</h1>
            <p className="mt-1 text-sm text-muted-foreground">Välj område och nivå. En runda är {ROUND_LENGTH} uppgifter, och du får nya uppgifter varje gång.</p>
          </div>
          {!hasClass && (
            <Group label="Årskurs">
              {GRADES.map((g) => <button key={g} type="button" aria-pressed={grade === g} onClick={() => setPickedGrade(g)} className={chip(grade === g)}>Åk {g}</button>)}
            </Group>
          )}
          <Group label="Område">
            {AREAS.map((a) => (
              <button key={a.id} type="button" aria-pressed={choice.area === a.id} onClick={() => setChoice({ ...choice, area: a.id, subtopic: ALL })} className={chip(choice.area === a.id)}>{a.name}</button>
            ))}
          </Group>
          <Group label="Delmoment">
            <button type="button" aria-pressed={choice.subtopic === ALL} onClick={() => setChoice({ ...choice, subtopic: ALL })} className={chip(choice.subtopic === ALL)}>
              <Shuffle className="mr-1.5 inline h-4 w-4" />Blanda alla
            </button>
            {areaSubs.map((s) => (
              <button key={s.id} type="button" aria-pressed={choice.subtopic === s.id} onClick={() => setChoice({ ...choice, subtopic: s.id })} className={chip(choice.subtopic === s.id)}>{s.name}</button>
            ))}
          </Group>
          <Group label="Nivå">
            {TRAINING_LEVELS.map((l) => {
              const off = trainable(chosen, l.level, grade).length === 0;
              return (
                <button key={l.level} type="button" disabled={off} aria-pressed={choice.level === l.level} onClick={() => setChoice({ ...choice, level: l.level })} className={chip(choice.level === l.level, off)}>
                  <span className="block">{l.name}</span>
                  <span className={cn("block text-xs font-normal", choice.level === l.level ? "text-primary-foreground/85" : "text-muted-foreground")}>{l.text}</span>
                </button>
              );
            })}
          </Group>
          <Button size="lg" onClick={start} disabled={!canStart} className="min-h-[48px] w-full text-base sm:w-auto">Starta<ArrowRight className="ml-1.5 h-5 w-5" /></Button>
          {!canStart && <p role="alert" className="text-sm text-muted-foreground">Det finns inga uppgifter på den nivån i det här delmomentet. Välj en annan nivå.</p>}
        </section>
      )}

      {phase === "play" && task && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-muted-foreground">
            <span data-testid="uppg-progress">Uppgift {index + 1} av {ROUND_LENGTH} · {areaName} · {subName} · {levelName}</span>
            <span data-testid="uppg-streak">I rad: <strong className="text-foreground">{streak}</strong></span>
          </div>
          <section className="exercise-card space-y-4 rounded-3xl p-5 sm:p-6" aria-live="polite">
            <p className="whitespace-pre-wrap text-lg leading-relaxed sm:text-xl" data-testid="uppg-text"><MathText text={task.text} /></p>

            {auto && (
              <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
                <label className="min-w-0 flex-1 text-sm font-semibold">
                  Ditt svar
                  <input ref={inputRef} value={input} onChange={(e) => { setInput(e.target.value); if (!done) setVerdict(null); }} disabled={done}
                    inputMode="text" autoComplete="off" placeholder="t.ex. 12, 0,75 eller 3/4"
                    className="mt-1 block h-12 w-full rounded-2xl border border-input bg-background px-4 text-lg text-foreground disabled:opacity-70" />
                </label>
                {!done && <Button type="submit" size="lg" className="h-12 min-w-[110px] text-base" disabled={!input.trim()}>Svara</Button>}
              </form>
            )}
            {auto && verdict === "invalid" && <p role="alert" className="text-sm font-semibold text-coral">Skriv svaret som ett tal, till exempel 12, 0,75 eller 3/4.</p>}
            {auto && verdict === "form" && <p role="alert" className="text-sm font-semibold text-coral">Värdet stämmer, men skriv svaret i den form som uppgiften frågar efter.</p>}

            {!auto && !revealed && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Lös uppgiften på papper. Jämför sedan ditt svar med facit.</p>
                <Button ref={inputRef as never} size="lg" onClick={() => setRevealed(true)} className="h-12 text-base">Visa facit</Button>
              </div>
            )}
            {!auto && revealed && !done && (
              <div className="exercise-rise space-y-3">
                <Facit task={task} />
                <p className="text-sm font-semibold">Hur gick det?</p>
                <div className="flex flex-wrap gap-2">
                  <Button size="lg" onClick={() => settle(true)} className="h-12 text-base"><Check className="mr-1.5 h-5 w-5" />Jag hade rätt</Button>
                  <Button size="lg" variant="outline" onClick={() => settle(false)} className="h-12 text-base">Jag behöver öva mer</Button>
                </div>
              </div>
            )}

            {done && (
              <>
                <Feedback correct={verdict === "correct"} title={verdict === "correct" ? "Rätt!" : auto ? "Inte riktigt än" : "Bra att du kollade"}>
                  {verdict === "correct" ? (auto ? <Facit task={task} stepsOnly /> : "Snyggt jobbat.") : auto ? <Facit task={task} /> : "Titta på lösningen en gång till och prova en ny uppgift."}
                </Feedback>
                <Button ref={nextRef} size="lg" onClick={next} className="h-12 text-base">
                  {index + 1 >= ROUND_LENGTH ? "Se resultatet" : "Nästa uppgift"}<ArrowRight className="ml-1.5 h-5 w-5" />
                </Button>
              </>
            )}
            {!done && !revealed && task.hints.length > 0 && <HintToggle open={hint} onToggle={() => setHint(!hint)}><MathText text={task.hints[0]} /></HintToggle>}
          </section>
          <button type="button" onClick={() => setPhase("choose")} className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Byt område eller nivå</button>
        </>
      )}

      {phase === "done" && (
        <section className="exercise-card exercise-rise space-y-4 rounded-3xl p-6 text-center">
          <h1 className="font-orbitron text-2xl font-bold">Rundan är klar!</h1>
          <p className="text-lg" data-testid="uppg-result">Du fick <strong>{score} av {ROUND_LENGTH}</strong> rätt i {areaName.toLowerCase()} · {levelName.toLowerCase()}.</p>
          <p className="text-sm text-muted-foreground">{score >= 8 ? "Det här sitter bra – prova gärna en svårare nivå." : "Varje runda gör dig säkrare. Kör en till eller välj ett annat delmoment."}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="lg" onClick={start} className="h-12 text-base"><RotateCcw className="mr-1.5 h-5 w-5" />En runda till</Button>
            <Button size="lg" variant="outline" onClick={() => setPhase("choose")} className="h-12 text-base">Byt område eller nivå</Button>
          </div>
        </section>
      )}
    </ExerciseShell>
  );
};

const Facit = ({ task, stepsOnly = false }: { task: Task; stepsOnly?: boolean }) => (
  <div className="space-y-1 text-base" data-testid="uppg-facit">
    {!stepsOnly && <p><span className="font-semibold">Facit: </span><MathText text={task.answer} /></p>}
    {task.solution.map((s, i) => <p key={i} className="text-sm text-muted-foreground"><MathText text={s} /></p>)}
  </div>
);

export default Uppgifter;
