/** Sänka skepp – koordinatträning. Ren logik utan importer så den går att testa och återanvända. */
export type Pt = { x: number; y: number };
export type Ship = { cells: Pt[] };
export type LevelId = 1 | 2 | 3;
export interface SkeppLevel { id: LevelId; name: string; min: number; max: number; fleet: number[] }

export const LEVELS: SkeppLevel[] = [
  { id: 1, name: "Första kvadranten", min: 0, max: 10, fleet: [4, 3, 3, 2] },
  { id: 2, name: "Fyra kvadranter", min: -5, max: 5, fleet: [4, 3, 2, 2] },
  { id: 3, name: "Stora havet", min: -8, max: 8, fleet: [5, 4, 3, 3, 2] },
];
export const levelOf = (id: number): SkeppLevel => LEVELS.find((l) => l.id === id) ?? LEVELS[0];

/** Stjärnor per träff och vad radarn kostar. */
export const STARS_PER_HIT = 1;
export const RADAR_COST = 3;

export const key = (p: Pt) => `${p.x},${p.y}`;
export const fmtNum = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
export const fmtPt = (p: Pt) => `(${fmtNum(p.x)}, ${fmtNum(p.y)})`;
export const inRange = (l: SkeppLevel, p: Pt) => p.x >= l.min && p.x <= l.max && p.y >= l.min && p.y <= l.max;

/** Heltal med vanligt eller typografiskt minus; annat ger null. */
export function parseInt1(s: string): number | null {
  const t = s.trim().replace(/[−–]/g, "-");
  if (!/^-?\d{1,2}$/.test(t)) return null;
  const n = Number(t);
  return Object.is(n, -0) ? 0 : n;
}

/** Slumpar en flotta: raka skepp, inget överlapp och inga skepp som nuddar varandra. */
export function placeFleet(l: SkeppLevel, rnd: () => number = Math.random): Ship[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const ships: Ship[] = [];
    const blocked = new Set<string>();
    let ok = true;
    for (const len of l.fleet) {
      let placed = false;
      for (let t = 0; t < 300 && !placed; t++) {
        const horiz = rnd() < 0.5;
        const span = l.max - l.min + 1;
        const x0 = l.min + Math.floor(rnd() * (span - (horiz ? len - 1 : 0)));
        const y0 = l.min + Math.floor(rnd() * (span - (horiz ? 0 : len - 1)));
        const cells = Array.from({ length: len }, (_, i) => ({ x: x0 + (horiz ? i : 0), y: y0 + (horiz ? 0 : i) }));
        if (cells.some((c) => !inRange(l, c) || blocked.has(key(c)))) continue;
        ships.push({ cells });
        for (const c of cells) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) blocked.add(key({ x: c.x + dx, y: c.y + dy }));
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  throw new Error("Kunde inte placera flottan");
}

export interface ShotResult { hit: boolean; sunk: Pt[] | null; all: boolean }

/** Skott mot en flotta. `hits` är alla tidigare träffar (nycklar) på flottan, utan det nya skottet. */
export function resolveShot(ships: Ship[], hits: ReadonlySet<string>, p: Pt): ShotResult {
  const ship = ships.find((s) => s.cells.some((c) => c.x === p.x && c.y === p.y));
  if (!ship) return { hit: false, sunk: null, all: false };
  const now = new Set(hits); now.add(key(p));
  const sunk = ship.cells.every((c) => now.has(key(c))) ? ship.cells : null;
  const all = ships.every((s) => s.cells.every((c) => now.has(key(c))));
  return { hit: true, sunk, all };
}

export type RadarLine = { kind: "x" | "y"; value: number } | { kind: "diag" } | { kind: "anti" };
export const radarLabel = (r: RadarLine) =>
  r.kind === "x" ? `x = ${fmtNum(r.value)}` : r.kind === "y" ? `y = ${fmtNum(r.value)}` : r.kind === "diag" ? "y = x" : "y = −x";
export const onLine = (r: RadarLine, p: Pt) =>
  r.kind === "x" ? p.x === r.value : r.kind === "y" ? p.y === r.value : r.kind === "diag" ? p.y === p.x : p.y === -p.x;

/** Skeppsdelar som radarn hittar längs linjen. */
export function radarScan(ships: Ship[], r: RadarLine): Pt[] {
  return ships.flatMap((s) => s.cells.filter((c) => onLine(r, c)));
}

/** Kapten Koordinat: jagar runt träffar som inte sänkt något, annars slumpar han i ett rutmönster. */
export function botShot(l: SkeppLevel, shots: Readonly<Record<string, "hit" | "miss">>, sunk: ReadonlySet<string>, rnd: () => number = Math.random): Pt {
  const free = (p: Pt) => inRange(l, p) && !(key(p) in shots);
  const open = Object.entries(shots).filter(([k, v]) => v === "hit" && !sunk.has(k)).map(([k]) => {
    const [x, y] = k.split(",").map(Number); return { x, y };
  });
  if (open.length) {
    const cand: Pt[] = [];
    if (open.length >= 2) {
      const horiz = open.every((p) => p.y === open[0].y);
      const vals = open.map((p) => (horiz ? p.x : p.y));
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const ends = horiz ? [{ x: lo - 1, y: open[0].y }, { x: hi + 1, y: open[0].y }] : [{ x: open[0].x, y: lo - 1 }, { x: open[0].x, y: hi + 1 }];
      cand.push(...ends.filter(free));
    }
    if (!cand.length) for (const p of open) cand.push(...[{ x: p.x + 1, y: p.y }, { x: p.x - 1, y: p.y }, { x: p.x, y: p.y + 1 }, { x: p.x, y: p.y - 1 }].filter(free));
    if (cand.length) return cand[Math.floor(rnd() * cand.length)];
  }
  const all: Pt[] = []; const parity: Pt[] = [];
  for (let x = l.min; x <= l.max; x++) for (let y = l.min; y <= l.max; y++) {
    const p = { x, y }; if (!free(p)) continue;
    all.push(p); if ((x + y) % 2 === 0) parity.push(p);
  }
  const pool = parity.length ? parity : all;
  return pool[Math.floor(rnd() * pool.length)];
}

/** Fyrsiffrig rumskod för kompisläget. */
export const roomCode = (rnd: () => number = Math.random) => String(Math.floor(rnd() * 10000)).padStart(4, "0");
export const isRoomCode = (s: string) => /^\d{4}$/.test(s.trim());
