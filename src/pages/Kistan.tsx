import { backHomePath } from "@/lib/lastGrade";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, Lock, RotateCcw, Star, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { gameAction } from "@/lib/exerciseTasks";
import type { KistanMove } from "@/lib/kistan";
import ExerciseShell from "@/components/exercise/ExerciseShell";
import { useGameVisibility } from "@/hooks/useGameVisibility";
import KistanTile, { kistanBoxImg, kistanFishImg } from "@/components/kistan/KistanTile";
import {
  applyWrap, checkText, GROUP, kistanNum, solutionCheck, isSolved, isUnlocked, LEVELS, mergeBest, minMoves, nextLevel, opTiles, parseEquation, placeOp, placeTile,
  simplifyPair, stars as calcStars, trayTiles, WORLD_NAMES, wrapOf, type GameState, type Level, type OpKind, type ProgressMap, type Side, type SolutionCheck, type Term,
} from "@/lib/kistan";
import { kistanAvailable } from "@/lib/gameVisibility";

const Stars = ({ n, size = "h-4 w-4" }: { n: number; size?: string }) => (
  <span className="flex" aria-label={`${n} av 3 stjärnor`}>
    {[0, 1, 2].map((i) => <Star key={i} className={cn(size, i < n ? "kistan-gold fill-current" : "opacity-40")} />)}
  </span>
);

/** Nivåväljaren: fyra världar med tio nivåer var; nivåer låsta tills den förra är klarad, världar tills fem nivåer i förra är klarade. */
const LevelPicker = ({ progress, all, onPick }: { progress: ProgressMap; all: boolean; onPick: (id: string) => void }) => (
  <section className="kistan-board space-y-6 rounded-[1.75rem] p-4 sm:p-6">
    <div className="flex flex-col items-center gap-2 text-center">
      <div className="flex items-end gap-1">
        <img src={kistanBoxImg} alt="Kistan" className="h-20 w-20 drop-shadow-xl" />
        <img src={kistanFishImg} alt="" className="h-14 w-14 drop-shadow-xl" />
      </div>
      <h1 className="font-playful text-3xl font-bold drop-shadow sm:text-4xl">Gör kistan ensam!</h1>
      <p className="max-w-md text-sm opacity-90">Det du gör på ena sidan måste du göra på den andra. Få bort allt som står bredvid kistan.</p>
    </div>
    {WORLD_NAMES.map((name, w) => (
      <div key={name}>
        <h2 className="mb-2 font-playful text-xl font-bold drop-shadow">{w + 1}. {name}</h2>
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {LEVELS.filter((l) => l.world === w + 1).map((l) => {
            const open = isUnlocked(l.id, progress, all);
            const n = progress[l.id]?.stars ?? 0;
            return open ? (
              <button key={l.id} type="button" onClick={() => onPick(l.id)} aria-label={`Nivå ${l.id}`}
                className="kistan-tile flex aspect-square flex-col items-center justify-center rounded-xl text-2xl transition-transform hover:scale-105 active:scale-95 sm:text-3xl">
                {l.id.split("-")[1]}
                <Stars n={n} size="h-3 w-3 sm:h-4 sm:w-4" />
              </button>
            ) : (
              <div key={l.id} className="kistan-tile grid aspect-square place-items-center rounded-xl opacity-50">
                <Lock aria-label="Låst" className="h-5 w-5" />
              </div>
            );
          })}
        </div>
      </div>
    ))}
  </section>
);

/** Kontrollen: ursprungsekvationen med lösningen insatt i en egen färg, och att båda sidor blir lika. */
const CheckLine = ({ check }: { check: SolutionCheck }) => {
  const line = (parts: SolutionCheck["left"]) => parts.map((p, i) => <span key={i} className={cn(p.x && "kistan-check")}>{p.text}</span>);
  return (
    <div className="kistan-pop w-full text-center" aria-label={`Kontroll: ${checkText(check.left)} = ${checkText(check.right)}`}>
      <p className="text-sm font-semibold opacity-90">Kontrollera: sätt in <span className="kistan-check">x = {kistanNum(check.x)}</span> i ekvationen</p>
      <p className="font-playful text-2xl font-bold sm:text-3xl">{line(check.left)} = {line(check.right)}</p>
      <p className="font-playful text-xl font-bold">
        {kistanNum(check.leftValue)} = {kistanNum(check.rightValue)} {check.leftValue === check.rightValue && <span className="kistan-check">✓ Stämmer!</span>}
      </p>
    </div>
  );
};

type Pick = { kind: string; neg: boolean; op?: OpKind };

/** Själva spelplanen för en nivå. */
const Play = ({ level, onBack, onNext, onSolved }: {
  level: Level; onBack: () => void; onNext: (id: string) => void; onSolved: (stars: number, moves: number, log: KistanMove[]) => void;
}) => {
  const letters = level.world >= 3;
  const start = useMemo(() => parseEquation(level.eq), [level.eq]);
  const min = useMemo(() => minMoves(start), [start]);
  const [history, setHistory] = useState<GameState[]>([start]);
  const [log, setLog] = useState<KistanMove[]>([]);
  const [trayPick, setTrayPick] = useState<Pick | null>(null);
  const [boardPick, setBoardPick] = useState<{ side: Side; id: string } | null>(null);
  const [shake, setShake] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const state = history[history.length - 1] ?? start;
  const solved = isSolved(state);
  const earned = calcStars(state.moves, min);
  const check = useMemo(() => (solved ? solutionCheck(level.eq, state) : null), [solved, level.eq, state]);

  const reset = useCallback(() => { setHistory([start]); setLog([]); setTrayPick(null); setBoardPick(null); setShowResult(false); }, [start]);
  useEffect(reset, [reset]);
  useEffect(() => { if (solved) onSolved(earned, state.moves, log); }, [solved]); // eslint-disable-line react-hooks/exhaustive-deps

  const fail = (reason: string) => { toast(reason); setShake((n) => n + 1); };
  const push = (s: GameState, m: KistanMove) => { setHistory((h) => [...h, s]); setLog((l) => [...l, m]); };

  const tapSide = (side: Side) => {
    if (solved) return;
    const pick: Pick | null = trayPick ?? (state.pending ? { kind: state.pending.kind, neg: state.pending.neg, op: state.pending.op } : null);
    if (!pick) {
      if (wrapOf(state, side)) runWrap(side);
      return;
    }
    const r = pick.op ? placeOp(state, pick.op, Number(pick.kind) * (pick.neg ? -1 : 1), side) : placeTile(state, pick.kind, pick.neg, side);
    if ("reason" in r) return fail(r.reason);
    push(r.state, pick.op ? { a: "op", op: pick.op, n: Number(pick.kind) * (pick.neg ? -1 : 1), side } : { a: "tile", kind: pick.kind, neg: pick.neg, side });
    setTrayPick(r.state.pending ? pick : null);
    setBoardPick(null);
  };

  const runWrap = (side: Side) => {
    const r = applyWrap(state, side);
    setBoardPick(null);
    if ("reason" in r) return fail(r.reason);
    push(r.state, { a: "wrap", side });
  };

  const tapTerm = (side: Side, id: string) => {
    if (solved) return;
    if (trayPick || state.pending || wrapOf(state, side)) return tapSide(side);
    if (!boardPick || boardPick.side !== side) return setBoardPick({ side, id });
    if (boardPick.id === id) return setBoardPick(null);
    const r = simplifyPair(state, side, boardPick.id, id);
    const i = state[side].findIndex((t) => t.id === boardPick.id), j = state[side].findIndex((t) => t.id === id);
    setBoardPick(null);
    if ("reason" in r) return fail(r.reason);
    push(r.state, { a: "pair", side, i, j });
  };

  const sideName = (side: Side) => (side === "left" ? "vänster" : "höger");
  const wrapped = (["left", "right"] as Side[]).find((sd) => wrapOf(state, sd));
  const hint = solved ? "Kistan är ensam och allt är förenklat!"
    : state.pending?.op ? `${state.pending.op === "div" ? "Dela" : "Multiplicera"} ${sideName(state.pending.side)} sida med samma tal också!`
    : state.pending ? `Lägg samma bricka på ${sideName(state.pending.side)} sida också!`
    : wrapped ? `Tryck på ${sideName(wrapped)} sida för att räkna ut.`
    : trayPick ? "Tryck på en sida för att lägga brickan."
    : boardPick ? "Välj motsatsen, eller ett annat tal att slå ihop med."
    : "Välj en bricka nedanför, eller två brickor som tar ut varandra.";

  const plus = (i: number) => i > 0 && <span aria-hidden className="pointer-events-none font-playful text-2xl font-bold opacity-80 sm:text-3xl">+</span>;
  const renderTerm = (side: Side, t: Term) => t.kind === GROUP ? (
    <span onClick={(e) => { e.stopPropagation(); tapTerm(side, t.id); }}
      className={cn("flex cursor-pointer items-center gap-0.5 rounded-2xl", boardPick?.id === t.id && "kistan-ring")}
      aria-label={`${t.neg ? "minus " : ""}${t.coef ?? 1} gånger parentes`}>
      <span className="font-playful text-3xl font-bold">{t.neg ? "−" : ""}{(t.coef ?? 1) > 1 ? t.coef : ""}</span>
      <span aria-hidden className="text-4xl font-light sm:text-5xl">(</span>
      {(t.inner ?? []).map((u, j) => (
        <span key={u.id} className="flex items-center gap-0.5">
          {j > 0 && <span aria-hidden className="pointer-events-none font-playful text-xl font-bold opacity-80">+</span>}
          <KistanTile kind={u.kind} neg={u.neg} coef={u.coef} den={u.den} letters={letters} small />
        </span>
      ))}
      <span aria-hidden className="text-4xl font-light sm:text-5xl">)</span>
    </span>
  ) : (
    <span onClick={(e) => { e.stopPropagation(); tapTerm(side, t.id); }}>
      <KistanTile kind={t.kind} neg={t.neg} coef={t.coef} den={t.den} letters={letters} selected={boardPick?.id === t.id} />
    </span>
  );

  const renderSide = (side: Side) => {
    const w = wrapOf(state, side);
    const terms = (
      <div className="flex flex-wrap content-center items-center justify-center gap-2">
        {state[side].length === 0 && <KistanTile kind="0" neg={false} letters={letters} disabled />}
        {state[side].map((t, i) => (
          <span key={t.id} className="flex items-center gap-2">{plus(i)}{renderTerm(side, t)}</span>
        ))}
      </div>
    );
    return (
      <div onClick={() => tapSide(side)}
        className={cn(
          "kistan-half flex min-h-[34vh] flex-1 items-center justify-center rounded-3xl p-2 sm:p-3",
          state.pending?.side === side && "kistan-ring",
          trayPick && !state.pending && "kistan-ring-soft cursor-pointer",
          w && !state.pending && "kistan-ring-soft cursor-pointer",
        )}>
        {!w ? terms : w.op === "div" ? (
          <div className="flex flex-col items-center" aria-label={`Hela sidan delat med ${w.n}`}>
            {terms}
            <div className="my-1 h-1.5 w-full min-w-16 rounded-full bg-current" />
            <span className="kistan-gold font-playful text-4xl font-bold sm:text-5xl">{w.n < 0 ? `(−${-w.n})` : w.n}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1" aria-label={`Hela sidan gånger ${w.n}`}>
            <span className="kistan-gold font-playful text-4xl font-bold sm:text-5xl">{w.n < 0 ? `(−${-w.n})` : w.n}·</span>
            <span aria-hidden className="text-5xl font-light sm:text-6xl">(</span>{terms}<span aria-hidden className="text-5xl font-light sm:text-6xl">)</span>
          </div>
        )}
      </div>
    );
  };

  const next = nextLevel(level.id);
  const iconBtn = "h-11 w-11 rounded-full";

  return (
    <section className="kistan-board relative overflow-hidden rounded-[1.75rem]">
      <div className="flex items-center justify-between gap-2 p-3">
        <Button variant="secondary" size="icon" aria-label="Alla nivåer" onClick={onBack} className={iconBtn}><ArrowLeft /></Button>
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-80">{WORLD_NAMES[level.world - 1]} · nivå {level.id.split("-")[1]}</p>
          <p className="font-playful text-xl font-bold" title="Dina drag / bästa möjliga">{state.moves}/{min} drag</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="icon" aria-label="Ångra" disabled={history.length <= 1}
            onClick={() => { setHistory((h) => h.slice(0, -1)); setLog((l) => l.slice(0, -1)); setTrayPick(null); setBoardPick(null); setShowResult(false); }} className={iconBtn}><Undo2 /></Button>
          <Button variant="secondary" size="icon" aria-label="Börja om" onClick={reset} className={iconBtn}><RotateCcw /></Button>
        </div>
      </div>

      <p role="status" className="px-4 text-center text-base font-semibold">{hint}</p>

      <div key={shake} className={cn("flex items-stretch gap-1.5 p-2 sm:gap-2 sm:p-3", shake > 0 && "kistan-shake")}>
        {renderSide("left")}
        <div className="self-center font-playful text-4xl font-bold drop-shadow sm:text-5xl">=</div>
        {renderSide("right")}
      </div>

      <div className="kistan-tray flex min-h-[80px] flex-wrap items-center justify-center gap-3 p-4">
        {solved ? (
          <div className="flex w-full flex-col items-center gap-3">
          {check && <CheckLine check={check} />}
          <Button size="lg" className="h-12 gap-2 rounded-full text-lg font-bold" onClick={() => setShowResult(true)}><Check />Visa resultat</Button>
          </div>
        ) : (
          <>
            {trayTiles(state).map((t) => (
              <KistanTile key={`${t.kind}${t.neg}`} kind={t.kind} neg={t.neg} letters={letters} small
                selected={!trayPick?.op && trayPick?.kind === t.kind && trayPick.neg === t.neg}
                onClick={() => !state.pending && setTrayPick((p) => (!p?.op && p?.kind === t.kind && p.neg === t.neg ? null : t))} />
            ))}
            {opTiles(state).map((o) => {
              const pick: Pick = { kind: String(Math.abs(o.n)), neg: o.n < 0, op: o.op };
              const on = trayPick?.op === o.op && trayPick.kind === pick.kind && trayPick.neg === pick.neg;
              const label = `${o.op === "div" ? "÷" : "·"}${o.n < 0 ? `(−${-o.n})` : o.n}`;
              return (
                <button key={label} type="button" aria-pressed={on}
                  aria-label={`${o.op === "div" ? "Dela hela sidan med" : "Multiplicera hela sidan med"} ${o.n < 0 ? "minus " : ""}${Math.abs(o.n)}`}
                  onClick={() => !state.pending && setTrayPick((p) => (p?.op === o.op && p.kind === pick.kind && p.neg === pick.neg ? null : pick))}
                  className={cn("kistan-tile kistan-pop grid h-12 min-w-12 place-items-center rounded-xl px-2 font-playful text-2xl font-bold transition-transform active:scale-95",
                    on && "kistan-ring -translate-y-2")}>
                  <span className="kistan-gold-ink">{label}</span>
                </button>
              );
            })}
          </>
        )}
      </div>

      {solved && showResult && (
        <div className="absolute inset-0 grid place-items-center bg-foreground/40 p-4">
          <div role="dialog" aria-modal="true" aria-label="Nivåresultat" className="kistan-pop exercise-card w-full max-w-sm rounded-3xl p-6 text-center text-foreground">
            <h2 className="font-playful text-3xl font-bold">Kistan är ensam!</h2>
            <div className="my-3 flex justify-center"><Stars n={earned} size="h-11 w-11" /></div>
            <p className="mb-5 text-sm">{state.moves} drag (bästa möjliga: {min})</p>
            <div className="flex justify-center gap-3">
              <Button variant="outline" size="lg" onClick={reset} className="rounded-full font-bold">Igen</Button>
              {next ? (
                <Button size="lg" onClick={() => onNext(next.id)} className="rounded-full font-bold">Nästa nivå</Button>
              ) : (
                <Button size="lg" onClick={onBack} className="rounded-full font-bold">Alla nivåer</Button>
              )}
            </div>
            <Button variant="link" className="mt-2" onClick={() => setShowResult(false)}>Visa spelplanen</Button>
          </div>
        </div>
      )}
    </section>
  );
};

/** Kistan: ekvationer med "samma sak på båda sidor", i fyra världar från bilder till parenteser. */
const Kistan = () => {
  const { user, isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const [progress, setProgress] = useState<ProgressMap>({});
  const [ownGrade, setOwnGrade] = useState<number | null | undefined>(undefined);
  const visibility = useGameVisibility(ownGrade && ownGrade >= 6 ? ownGrade : null);
  const levelId = params.get("niva");
  const level = LEVELS.find((l) => l.id === levelId && isUnlocked(l.id, progress, isAdmin));

  useEffect(() => { document.title = "Kistan · Mattebo"; }, []);
  useEffect(() => {
    if (!user) return;
    void supabase.from("kistan_progress").select("level_id,stars,best_moves").eq("user_id", user.id).then(({ data }) => {
      setProgress(Object.fromEntries((data ?? []).map((r) => [r.level_id, { stars: r.stars, best_moves: r.best_moves }])));
    });
  }, [user]);
  useEffect(() => {
    if (!user) return;
    void supabase.from("profiles").select("class_grade").eq("id", user.id).maybeSingle().then(({ data }) => {
      setOwnGrade(data?.class_grade ?? null);
    });
  }, [user]);

  const goTo = (id: string | null) => setParams(id ? { niva: id } : {}, { replace: false });

  const saveSolved = (lvl: Level) => (stars: number, moves: number, log: KistanMove[]) => {
    const best = mergeBest(progress[lvl.id], stars, moves);
    if (best) setProgress((p) => ({ ...p, [lvl.id]: best }));
    // The server replays the moves and alone saves stars and unlocks.
    if (user) void gameAction("kistan", "solve", { levelId: lvl.id, moves: log });
  };

  const done = Object.keys(progress).length;

  /** Spelet följer lärarens spelmatris; lärare och icke-elever släpps igenom. */
  if (!isAdmin && user && (ownGrade === undefined || !visibility.loaded)) {
    return (
      <ExerciseShell title="Kistan · Gör kistan ensam">
        <p className="py-16 text-center text-sm text-muted-foreground">Laddar …</p>
      </ExerciseShell>
    );
  }
  if (!kistanAvailable(ownGrade, isAdmin, visibility.rows)) {
    return (
      <ExerciseShell title="Kistan · Gör kistan ensam">
        <section className="kistan-board mt-6 rounded-[1.75rem] p-6 text-center">
          <img src={kistanBoxImg} alt="Kistan" className="mx-auto h-16 w-16 drop-shadow-xl" />
          <h1 className="mt-2 font-playful text-2xl font-bold">Kistan är inte öppen för din klass just nu</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm opacity-90">I din klass övar du med de andra spelen i stället.</p>
          <Link to={backHomePath()} className="mt-4 inline-flex rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">
            Till Mattebo
          </Link>
        </section>
      </ExerciseShell>
    );
  }

  return (
    <ExerciseShell title="Kistan · Gör kistan ensam" progress={{ value: done, total: LEVELS.length, showLabel: false }}>
      {level ? (
        <Play key={level.id} level={level} onBack={() => goTo(null)} onNext={goTo} onSolved={saveSolved(level)} />
      ) : (
        <>
          <LevelPicker progress={progress} all={isAdmin} onPick={goTo} />
          <p className="text-center text-sm text-muted-foreground">
            {done} av {LEVELS.length} nivåer klarade · {Object.values(progress).reduce((s, p) => s + p.stars, 0)} stjärnor
          </p>
        </>
      )}
    </ExerciseShell>
  );
};

export default Kistan;
