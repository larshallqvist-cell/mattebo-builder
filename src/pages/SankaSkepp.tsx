import { backHomePath } from "@/lib/lastGrade";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  botShot, fmtNum, fmtPt, inRange, isRoomCode, key, LEVELS, levelOf, parseInt1, placeFleet, RADAR_COST,
  radarLabel, radarScan, resolveShot, roomCode, STARS_PER_HIT,
  type LevelId, type Pt, type RadarLine, type Ship, type ShotResult, type SkeppLevel,
} from "@/lib/sankaskepp";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Mode = "menu" | "bot" | "host" | "join" | "friend";
type Mark = "hit" | "miss";
type Fx = { text: string; kind: "boom" | "plask" | "sunk" | "radar"; id: number };
type Msg =
  | { t: "hello" } | { t: "start"; level: LevelId }
  | { t: "shot"; x: number; y: number }
  | ({ t: "result"; x: number; y: number } & ShotResult)
  | { t: "radar"; line: RadarLine } | { t: "radarResult"; line: RadarLine; cells: Pt[] }
  | { t: "again" };

/* ---------- Spelplan ---------- */
function Board({ level, title, ships, marks, sunk, pings, beam, target, small }: {
  level: SkeppLevel; title: string; ships?: Ship[]; marks: Record<string, Mark>; sunk: Pt[][];
  pings?: Set<string>; beam?: RadarLine | null; target?: Pt | null; small?: boolean;
}) {
  const { min, max } = level;
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const pad = 1.1;
  const vb = `${min - pad} ${-max - pad} ${max - min + 2 * pad} ${max - min + 2 * pad}`;
  const showEvery = max - min > 12 ? 2 : 1;
  const beamLine = beam && (beam.kind === "x" ? [beam.value, min - 0.5, beam.value, max + 0.5]
    : beam.kind === "y" ? [min - 0.5, beam.value, max + 0.5, beam.value]
    : beam.kind === "diag" ? [min - 0.5, min - 0.5, max + 0.5, max + 0.5] : [min - 0.5, max + 0.5, max + 0.5, min - 0.5]);
  const rect = (cells: Pt[], cls: string) => {
    const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
    const x0 = Math.min(...xs) - 0.38, x1 = Math.max(...xs) + 0.38, y0 = Math.min(...ys) - 0.38, y1 = Math.max(...ys) + 0.38;
    return <rect x={x0} y={-y1} width={x1 - x0} height={y1 - y0} rx={0.3} className={cls} />;
  };
  return (
    <figure className={cn("arc-board", small && "arc-board-small")}>
      <figcaption className="arc-pixel text-[10px] sm:text-xs">{title}</figcaption>
      <svg viewBox={vb} role="img" aria-label={`${title}, rutnät från ${fmtNum(min)} till ${fmtNum(max)}`} className="block w-full">
        <rect x={min - pad} y={-max - pad} width={max - min + 2 * pad} height={max - min + 2 * pad} className="arc-water" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={t} y1={-max - 0.5} x2={t} y2={-min + 0.5} className="arc-gridline" />
            <line x1={min - 0.5} y1={-t} x2={max + 0.5} y2={-t} className="arc-gridline" />
          </g>
        ))}
        {/* axlar */}
        <line x1={min - 0.6} y1={0} x2={max + 0.7} y2={0} className="arc-axis" />
        <line x1={0} y1={-min + 0.6} x2={0} y2={-max - 0.7} className="arc-axis" />
        <text x={max + 0.75} y={0.45} className="arc-axislabel">x</text>
        <text x={0.25} y={-max - 0.6} className="arc-axislabel">y</text>
        {ticks.filter((t) => t !== 0 && t % showEvery === 0).map((t) => (
          <g key={`l${t}`}>
            <text x={t} y={min < 0 ? 0.62 : -min + 0.95} textAnchor="middle" className="arc-tick">{fmtNum(t)}</text>
            <text x={min < 0 ? -0.22 : min - 0.6} y={-t + 0.17} textAnchor="end" className="arc-tick">{fmtNum(t)}</text>
          </g>
        ))}
        <text x={min < 0 ? -0.2 : min - 0.6} y={min < 0 ? 0.62 : -min + 0.95} textAnchor="end" className="arc-tick">0</text>
        {beamLine && <line x1={beamLine[0]} y1={-beamLine[1]} x2={beamLine[2]} y2={-beamLine[3]} className="arc-beam" />}
        {ships?.map((s, i) => <g key={i}>{rect(s.cells, "arc-ship")}</g>)}
        {sunk.map((s, i) => <g key={`s${i}`}>{rect(s, "arc-sunk")}</g>)}
        {pings && [...pings].map((k) => { const [x, y] = k.split(",").map(Number); return <circle key={`p${k}`} cx={x} cy={-y} r={0.36} className="arc-ping" />; })}
        {Object.entries(marks).map(([k, m]) => {
          const [x, y] = k.split(",").map(Number);
          return m === "hit"
            ? <polygon key={k} className="arc-hit" points={Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 0.2 : 0.45; const a = (i * Math.PI) / 8; return `${x + r * Math.cos(a)},${-y + r * Math.sin(a)}`; }).join(" ")} />
            : <circle key={k} cx={x} cy={-y} r={0.2} className="arc-miss" />;
        })}
        {target && inRange(level, target) && (
          <g className="arc-target"><circle cx={target.x} cy={-target.y} r={0.42} /><line x1={target.x - 0.6} y1={-target.y} x2={target.x + 0.6} y2={-target.y} /><line x1={target.x} y1={-target.y - 0.6} x2={target.x} y2={-target.y + 0.6} /></g>
        )}
      </svg>
    </figure>
  );
}

function NumBox({ id, label, hint, value, onChange, negatives, disabled, inputRef, onEnter }: {
  id: string; label: string; hint: string; value: string; onChange: (v: string) => void; negatives: boolean;
  disabled: boolean; inputRef?: React.Ref<HTMLInputElement>; onEnter: () => void;
}) {
  return (
    <label htmlFor={id} className="flex flex-col items-center gap-1">
      <span className="arc-pixel text-[10px] sm:text-xs">{label} <span className="opacity-80">{hint}</span></span>
      <span className="flex items-center gap-1">
        {negatives && (
          <button type="button" disabled={disabled} aria-label={`Byt tecken på ${label}`}
            onClick={() => onChange(/^[-−]/.test(value.trim()) ? value.trim().slice(1) : `-${value.trim()}`)}
            className="arc-btn arc-btn-red h-14 w-11 text-xl">±</button>
        )}
        <input id={id} ref={inputRef} value={value} disabled={disabled} inputMode="numeric" autoComplete="off" aria-label={`${label}-koordinat`}
          onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEnter(); }}
          className="arc-input h-14 w-20 text-center text-2xl" />
      </span>
    </label>
  );
}

/* ---------- Själva matchen ---------- */
function Battle({ level, versus, myTurn, setMyTurn, send, incoming, onLeave, onAgain }: {
  level: SkeppLevel; versus: "bot" | "friend"; myTurn: boolean; setMyTurn: (b: boolean) => void;
  send?: (m: Msg) => void; incoming?: Msg & { n: number } | null; onLeave: () => void; onAgain: () => void;
}) {
  const [myShips] = useState(() => placeFleet(level));
  const botShips = useRef<Ship[]>(versus === "bot" ? placeFleet(level) : []);
  const [shots, setShots] = useState<Record<string, Mark>>({});
  const [enemySunk, setEnemySunk] = useState<Pt[][]>([]);
  const [taken, setTaken] = useState<Record<string, Mark>>({});
  const [mySunk, setMySunk] = useState<Pt[][]>([]);
  const [stars, setStars] = useState(0);
  const [pings, setPings] = useState<Set<string>>(new Set());
  const [beam, setBeam] = useState<RadarLine | null>(null);
  const [radarOpen, setRadarOpen] = useState(false);
  const [rKind, setRKind] = useState<RadarLine["kind"]>("x");
  const [rVal, setRVal] = useState("");
  const [xs, setXs] = useState(""); const [ys, setYs] = useState("");
  const [msg, setMsg] = useState("Skriv in en koordinat och tryck Skjut!");
  const [fx, setFx] = useState<Fx | null>(null);
  const [winner, setWinner] = useState<"me" | "them" | null>(null);
  const [incomingShot, setIncomingShot] = useState<Pt | null>(null);
  const [waiting, setWaiting] = useState(false);
  const xRef = useRef<HTMLInputElement>(null);
  const takenRef = useRef(taken); takenRef.current = taken;
  const mySunkRef = useRef(mySunk); mySunkRef.current = mySunk;
  const neg = level.min < 0;

  const boom = (kind: Fx["kind"], text: string) => setFx({ kind, text, id: Date.now() + Math.random() });

  const parsedTarget: Pt | null = useMemo(() => {
    const x = parseInt1(xs), y = parseInt1(ys);
    return x === null || y === null ? null : { x, y };
  }, [xs, ys]);

  /** Mitt skott har fått svar (från kaptenen eller kompisen). */
  const applyMyResult = useCallback((p: Pt, r: ShotResult) => {
    setShots((s) => ({ ...s, [key(p)]: r.hit ? "hit" : "miss" }));
    if (r.hit) setStars((s) => s + STARS_PER_HIT);
    if (r.sunk) { setEnemySunk((s) => [...s, r.sunk!]); boom("sunk", "SÄNKT!"); }
    else boom(r.hit ? "boom" : "plask", r.hit ? "BOOM!" : "PLASK!");
    setMsg(r.hit ? `Träff på ${fmtPt(p)}! ⭐ +${STARS_PER_HIT}` : `Miss på ${fmtPt(p)}. Bara vatten där.`);
    if (r.all) { setWinner("me"); return; }
    setMyTurn(false);
  }, [setMyTurn]);

  /** Motståndaren skjuter på mig. */
  const takeShot = useCallback((p: Pt): ShotResult => {
    const hits = new Set(Object.entries(takenRef.current).filter(([, v]) => v === "hit").map(([k]) => k));
    const r = resolveShot(myShips, hits, p);
    setTaken((t) => ({ ...t, [key(p)]: r.hit ? "hit" : "miss" }));
    if (r.sunk) setMySunk((s) => [...s, r.sunk!]);
    setIncomingShot(p);
    const who = versus === "bot" ? "Kapten Koordinat" : "Kompisen";
    setMsg(`${who} sköt på ${fmtPt(p)} – ${r.sunk ? "och sänkte ett av dina skepp!" : r.hit ? "träff på ditt skepp!" : "miss!"} Din tur.`);
    if (r.all) setWinner("them"); else setMyTurn(true);
    return r;
  }, [myShips, versus, setMyTurn]);

  const fire = () => {
    if (!myTurn || winner || waiting) return;
    const x = parseInt1(xs), y = parseInt1(ys);
    if (x === null || y === null) { setMsg("Skriv ett heltal i båda rutorna. Först x, sedan y."); return; }
    const p = { x, y };
    if (!inRange(level, p)) { setMsg(`Punkten ${fmtPt(p)} ligger utanför havet. Använd tal från ${fmtNum(level.min)} till ${fmtNum(level.max)}.`); return; }
    if (key(p) in shots) { setMsg(`Du har redan skjutit på ${fmtPt(p)}. Välj en ny punkt.`); return; }
    setXs(""); setYs("");
    if (versus === "bot") {
      const hits = new Set(Object.entries(shots).filter(([, v]) => v === "hit").map(([k]) => k));
      applyMyResult(p, resolveShot(botShips.current, hits, p));
    } else { setWaiting(true); setMsg(`Skjuter på ${fmtPt(p)} …`); send?.({ t: "shot", x, y }); }
  };

  // Kaptenen svarar efter en kort stund.
  useEffect(() => {
    if (versus !== "bot" || myTurn || winner) return;
    const t = window.setTimeout(() => {
      const sunkSet = new Set(mySunkRef.current.flat().map(key));
      takeShot(botShot(level, takenRef.current, sunkSet));
    }, 1100);
    return () => window.clearTimeout(t);
  }, [versus, myTurn, winner, level, takeShot]);

  // Meddelanden från kompisen.
  useEffect(() => {
    if (!incoming) return;
    const m = incoming;
    if (m.t === "shot") { const r = takeShot({ x: m.x, y: m.y }); send?.({ t: "result", x: m.x, y: m.y, ...r }); }
    if (m.t === "result") { setWaiting(false); applyMyResult({ x: m.x, y: m.y }, m); }
    if (m.t === "radar") send?.({ t: "radarResult", line: m.line, cells: radarScan(myShips, m.line) });
    if (m.t === "radarResult") showRadar(m.line, m.cells);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  const showRadar = (line: RadarLine, cells: Pt[]) => {
    setBeam(line); boom("radar", "RADAR!");
    setPings((p) => { const n = new Set(p); cells.forEach((c) => { if (!(key(c) in shots)) n.add(key(c)); }); return n; });
    setMsg(cells.length ? `Radarn hittade ${cells.length} skeppsdel${cells.length > 1 ? "ar" : ""} på linjen ${radarLabel(line)}! Gröna ringar visar var.` : `Inga skepp på linjen ${radarLabel(line)}.`);
    window.setTimeout(() => setBeam(null), 1800);
  };

  const useRadar = () => {
    if (stars < RADAR_COST) return;
    let line: RadarLine;
    if (rKind === "x" || rKind === "y") {
      const v = parseInt1(rVal);
      if (v === null || v < level.min || v > level.max) { setMsg(`Skriv ett tal från ${fmtNum(level.min)} till ${fmtNum(level.max)} för radarlinjen.`); return; }
      line = { kind: rKind, value: v };
    } else line = { kind: rKind } as RadarLine;
    setStars((s) => s - RADAR_COST); setRadarOpen(false); setRVal("");
    if (versus === "bot") showRadar(line, radarScan(botShips.current, line));
    else send?.({ t: "radar", line });
  };

  useEffect(() => { if (myTurn && !winner) xRef.current?.focus({ preventScroll: true }); }, [myTurn, winner]);
  // Ta bort radarringar som skjutits på.
  useEffect(() => { setPings((p) => { const n = new Set([...p].filter((k) => !(k in shots))); return n.size === p.size ? p : n; }); }, [shots]);

  const sunkCount = enemySunk.length, total = level.fleet.length;

  return (
    <div className="space-y-3">
      <div className="arc-panel flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <span className="arc-pixel text-[10px] sm:text-xs">NIVÅ {level.id} · {level.name.toUpperCase()}</span>
        <span className="arc-pixel text-[10px] sm:text-xs">⭐ {stars} · SÄNKTA {sunkCount}/{total}</span>
      </div>

      <div className={cn("arc-turn arc-pixel", myTurn ? "arc-turn-me" : "arc-turn-them")} aria-live="polite">
        {winner ? (winner === "me" ? "🏆 DU VANN!" : "💥 FLOTTAN SÄNKT!") : myTurn ? "DIN TUR – SIKTA!" : versus === "bot" ? "KAPTEN KOORDINAT SIKTAR …" : "KOMPISENS TUR …"}
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative">
          <Board level={level} title="FIENDENS HAV" marks={shots} sunk={enemySunk} pings={pings} beam={beam} target={parsedTarget} />
          {fx && <div key={fx.id} className={cn("arc-fx arc-pixel", `arc-fx-${fx.kind}`)} onAnimationEnd={() => setFx(null)}>{fx.text}</div>}
        </div>

        <div className="space-y-3">
          <div className="arc-panel space-y-3 p-3">
            <p className="text-center text-sm font-bold">
              <span className="arc-chip arc-chip-x">x först 👉 korridoren</span>{" "}
              <span className="arc-chip arc-chip-y">sedan y ⬆ hissen</span>
            </p>
            <div className="flex items-end justify-center gap-3">
              <span className="arc-pixel pb-4 text-2xl">(</span>
              <NumBox id="ss-x" label="x" hint="→" value={xs} onChange={setXs} negatives={neg} disabled={!myTurn || !!winner || waiting} inputRef={xRef} onEnter={() => document.getElementById("ss-y")?.focus()} />
              <span className="arc-pixel pb-4 text-2xl">,</span>
              <NumBox id="ss-y" label="y" hint="↑" value={ys} onChange={setYs} negatives={neg} disabled={!myTurn || !!winner || waiting} onEnter={fire} />
              <span className="arc-pixel pb-4 text-2xl">)</span>
            </div>
            <button type="button" onClick={fire} disabled={!myTurn || !!winner || waiting} className="arc-btn arc-btn-green arc-pixel h-14 w-full text-base">SKJUT! 💣</button>
            <p className="min-h-[2.5rem] text-center text-sm font-semibold" aria-live="polite">{msg}</p>
          </div>

          <div className="arc-panel p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="arc-pixel text-[10px] sm:text-xs">📡 RADAR · {RADAR_COST} ⭐</span>
              <button type="button" disabled={stars < RADAR_COST || !!winner} onClick={() => setRadarOpen((o) => !o)} className="arc-btn arc-btn-yellow arc-pixel h-11 px-3 text-[10px]">
                {stars < RADAR_COST ? `${RADAR_COST - stars} ⭐ KVAR` : radarOpen ? "STÄNG" : "AKTIVERA"}
              </button>
            </div>
            {radarOpen && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["x", "y", "diag", ...(neg ? ["anti"] : [])] as RadarLine["kind"][]).map((k) => (
                    <button key={k} type="button" onClick={() => setRKind(k)} aria-pressed={rKind === k}
                      className={cn("arc-btn h-11 text-sm font-bold", rKind === k ? "arc-btn-green" : "arc-btn-blue")}>
                      {k === "x" ? "x = …" : k === "y" ? "y = …" : k === "diag" ? "y = x" : "y = −x"}
                    </button>
                  ))}
                </div>
                {(rKind === "x" || rKind === "y") && (
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-lg font-bold">{rKind} =</span>
                    {neg && <button type="button" onClick={() => setRVal((v) => (/^[-−]/.test(v) ? v.slice(1) : `-${v}`))} className="arc-btn arc-btn-red h-11 w-10">±</button>}
                    <input aria-label={`Värde för ${rKind}`} value={rVal} onChange={(e) => setRVal(e.target.value)} inputMode="numeric" onKeyDown={(e) => { if (e.key === "Enter") useRadar(); }} className="arc-input h-11 w-16 text-center text-xl" />
                  </div>
                )}
                <button type="button" onClick={useRadar} className="arc-btn arc-btn-green arc-pixel h-11 w-full text-xs">SKANNA LINJEN</button>
              </div>
            )}
          </div>

          <Board small level={level} title="DIN FLOTTA" ships={myShips} marks={taken} sunk={mySunk} target={incomingShot} />
        </div>
      </div>

      {winner && (
        <div className="arc-panel space-y-3 p-4 text-center">
          <p className="arc-pixel text-sm sm:text-base">{winner === "me" ? "SNYGGT SIKTAT, AMIRAL!" : "BRA KÄMPAT – NY CHANS?"}</p>
          <p className="text-sm font-semibold">Du sköt {Object.keys(shots).length} skott och träffade {Object.values(shots).filter((v) => v === "hit").length}.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={onAgain} className="arc-btn arc-btn-green arc-pixel h-12 px-4 text-xs">SPELA IGEN</button>
            <button type="button" onClick={onLeave} className="arc-btn arc-btn-blue arc-pixel h-12 px-4 text-xs">MENY</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Sidan ---------- */
export default function SankaSkepp() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("menu");
  const [levelId, setLevelId] = useState<LevelId>(1);
  const [round, setRound] = useState(0);
  const [myTurn, setMyTurn] = useState(true);
  const [code, setCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [status, setStatus] = useState("");
  const [incoming, setIncoming] = useState<(Msg & { n: number }) | null>(null);
  const chan = useRef<RealtimeChannel | null>(null);
  const role = useRef<"host" | "guest">("host");
  const paired = useRef(false);
  const counter = useRef(0);

  const send = useCallback((m: Msg) => { chan.current?.send({ type: "broadcast", event: "m", payload: m }); }, []);

  const closeRoom = useCallback(() => {
    if (chan.current) supabase.removeChannel(chan.current);
    chan.current = null; paired.current = false;
  }, []);
  useEffect(() => closeRoom, [closeRoom]);

  const openRoom = (c: string, as: "host" | "guest") => {
    closeRoom();
    role.current = as; setCode(c);
    const ch = supabase.channel(`sankaskepp-${c}`, { config: { broadcast: { self: false }, presence: { key: user?.id ?? crypto.randomUUID() } } });
    ch.on("broadcast", { event: "m" }, ({ payload }) => {
      const m = payload as Msg;
      if (m.t === "hello" && role.current === "host") {
        if (paired.current) return;
        paired.current = true; send({ t: "start", level: levelRef.current });
        setMyTurn(true); setRound((r) => r + 1); setMode("friend"); setStatus("");
        return;
      }
      if (m.t === "start" && role.current === "guest") {
        paired.current = true; setLevelId(m.level); setMyTurn(false); setRound((r) => r + 1); setMode("friend"); setStatus("");
        return;
      }
      if (m.t === "again") { setMyTurn(role.current === "guest"); setRound((r) => r + 1); return; }
      setIncoming({ ...m, n: ++counter.current });
    });
    ch.on("presence", { event: "leave" }, () => { if (paired.current) setStatus("Kompisen lämnade matchen."); });
    ch.subscribe(async (s) => {
      if (s === "SUBSCRIBED") {
        await ch.track({ at: Date.now() });
        if (as === "guest") {
          const others = Object.keys(ch.presenceState()).length;
          if (others > 2) { setStatus("Rummet är fullt."); return; }
          send({ t: "hello" });
          setStatus("Ansluter … Be kompisen hålla sidan öppen.");
          window.setTimeout(() => { if (!paired.current) setStatus("Hittade ingen kompis med den koden. Kolla siffrorna."); }, 6000);
        }
      } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") setStatus("Anslutningen strulade. Prova igen.");
    });
    chan.current = ch;
  };
  const levelRef = useRef(levelId); levelRef.current = levelId;

  const level = levelOf(levelId);
  const leave = () => { closeRoom(); setMode("menu"); setStatus(""); setCode(""); };

  return (
    <div className="arcade min-h-screen">
      <div className="arc-clouds" aria-hidden />
      <main className="relative mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
        <header className="mb-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => (mode === "menu" ? navigate(backHomePath()) : leave())} className="arc-btn arc-btn-blue arc-pixel h-11 px-3 text-[10px]">◀ {mode === "menu" ? "TILLBAKA" : "MENY"}</button>
          <h1 className="arc-title arc-pixel text-center text-lg sm:text-3xl">SÄNKA SKEPP</h1>
          <span className="arc-coin" aria-hidden>⭐</span>
        </header>

        {mode === "menu" && (
          <div className="space-y-4">
            <div className="arc-panel p-4 text-center">
              <p className="text-base font-bold sm:text-lg">Hitta och sänk fiendens flotta genom att skriva in koordinater!</p>
              <p className="mt-1 text-sm font-semibold">Gå <b>x</b> steg längs korridoren först, åk sedan <b>y</b> våningar med hissen. Varje träff ger en ⭐. För {RADAR_COST} ⭐ kan du skanna en hel linje med radarn.</p>
            </div>
            <div className="arc-panel p-4">
              <p className="arc-pixel mb-3 text-center text-xs">VÄLJ NIVÅ</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {LEVELS.map((l) => (
                  <button key={l.id} type="button" onClick={() => setLevelId(l.id)} aria-pressed={levelId === l.id}
                    className={cn("arc-btn flex flex-col items-center gap-1 px-3 py-3", levelId === l.id ? "arc-btn-yellow" : "arc-btn-blue")}>
                    <span className="arc-pixel text-xs">NIVÅ {l.id}</span>
                    <span className="text-sm font-bold">{l.name}</span>
                    <span className="text-xs font-semibold">{fmtNum(l.min)} till {fmtNum(l.max)}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => { setMyTurn(true); setRound((r) => r + 1); setMode("bot"); }} className="arc-btn arc-btn-red arc-pixel flex h-24 flex-col items-center justify-center gap-2 text-xs sm:text-sm">
                <span className="text-3xl">🤖</span>MOT KAPTEN KOORDINAT
              </button>
              <button type="button" onClick={() => setMode("host")} className="arc-btn arc-btn-green arc-pixel flex h-24 flex-col items-center justify-center gap-2 text-xs sm:text-sm">
                <span className="text-3xl">🤝</span>SPELA MOT KOMPIS
              </button>
            </div>
          </div>
        )}

        {mode === "host" && (
          <div className="mx-auto max-w-md space-y-4">
            <div className="arc-panel space-y-3 p-4 text-center">
              {code && role.current === "host" ? (
                <>
                  <p className="arc-pixel text-xs">DIN RUMSKOD</p>
                  <p className="arc-code arc-pixel">{code}</p>
                  <p className="text-sm font-semibold">Be kompisen trycka på ”Jag har en kod” och skriva in siffrorna. Ni spelar nivå {levelId}. Du börjar.</p>
                  <p className="arc-pixel animate-pulse text-[10px]">VÄNTAR PÅ KOMPIS …</p>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => openRoom(roomCode(), "host")} className="arc-btn arc-btn-green arc-pixel h-14 w-full text-xs">SKAPA RUM (NIVÅ {levelId})</button>
                  <button type="button" onClick={() => setMode("join")} className="arc-btn arc-btn-yellow arc-pixel h-14 w-full text-xs">JAG HAR EN KOD</button>
                </>
              )}
              {status && <p className="text-sm font-bold">{status}</p>}
            </div>
          </div>
        )}

        {mode === "join" && (
          <div className="mx-auto max-w-md">
            <form className="arc-panel space-y-3 p-4 text-center" onSubmit={(e) => { e.preventDefault(); if (isRoomCode(joinCode)) openRoom(joinCode.trim(), "guest"); else setStatus("Koden har fyra siffror."); }}>
              <label htmlFor="ss-code" className="arc-pixel block text-xs">SKRIV KOMPISENS KOD</label>
              <input id="ss-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoFocus className="arc-input arc-pixel h-16 w-48 text-center text-3xl tracking-[0.3em]" />
              <button type="submit" className="arc-btn arc-btn-green arc-pixel h-14 w-full text-xs">ANSLUT</button>
              {status && <p className="text-sm font-bold">{status}</p>}
            </form>
          </div>
        )}

        {(mode === "bot" || mode === "friend") && (
          <>
            {status && <p className="arc-panel mb-3 p-2 text-center text-sm font-bold">{status}</p>}
            <Battle key={`${mode}-${round}`} level={level} versus={mode === "bot" ? "bot" : "friend"} myTurn={myTurn} setMyTurn={setMyTurn}
              send={mode === "friend" ? send : undefined} incoming={mode === "friend" ? incoming : null} onLeave={leave}
              onAgain={() => { if (mode === "friend") { send({ t: "again" }); setMyTurn(role.current === "host"); } else setMyTurn(true); setRound((r) => r + 1); }} />
          </>
        )}
      </main>
    </div>
  );
}
