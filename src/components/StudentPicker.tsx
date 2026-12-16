import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Dices, Loader2, RotateCcw, Users, X, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { CalendarEvent } from "@/hooks/useCalendarEvents";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { drawStudent, groupStudents, lessonGroup, parsePickerDay, schoolDay, pickerTickDelay, pickerDisplayNames, PARTY_COLORS, confettiPieces, type PickerGroup, type PickerStudent } from "@/lib/studentPicker";

export default function StudentPicker({ grade, events }: { grade: number; events: CalendarEvent[] }) {
  const { isAdmin, user } = useAuth();
  // Hide in student preview too; database access still enforces the real role.
  if (!isAdmin || !user) return null;
  return <TeacherPicker key={`${user.id}-${grade}`} grade={grade} events={events} teacherId={user.id} />;
}

/**
 * The picker itself. `standalone` renders a plain overlay instead of a Radix
 * dialog, for mounting inside the slideshow tab (another document), where the
 * teacher needs it on top of a running presentation.
 */
export function TeacherPicker({ grade, events, teacherId, standalone = false, studio = false, keyboardPaused = false, onClosed }: { grade: number; events: CalendarEvent[]; teacherId: string; standalone?: boolean; studio?: boolean; keyboardPaused?: boolean; onClosed?: () => void }) {
  const [open, setOpen] = useState(studio);
  const [collapsed, setCollapsed] = useState(false);
  const [students, setStudents] = useState<PickerStudent[]>([]);
  const displayNames = useMemo(() => pickerDisplayNames(students), [students]);
  const shownName = (student: PickerStudent | null | undefined) => student ? displayNames.get(student.id) ?? student.name : undefined;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [group, setGroup] = useState<PickerGroup>("all");
  const [listOpen, setListOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [display, setDisplay] = useState<PickerStudent | null>(null);
  const [reel, setReel] = useState<PickerStudent[]>([]);
  const [spinNumber, setSpinNumber] = useState(0);
  const [reshuffled, setReshuffled] = useState(false);
  // Studio party mode: every finished draw gets a new burst of confetti and a colour.
  const [burst, setBurst] = useState(0);
  const confetti = useMemo(() => confettiPieces(burst), [burst]);
  const [storageError, setStorageError] = useState(false);
  const key = `mattebo-picker-${teacherId}-${grade}`;
  const [dayState, setDayState] = useState(() => {
    try { return parsePickerDay(localStorage.getItem(key), schoolDay()); }
    catch { return parsePickerDay(null, schoolDay()); }
  });
  const dayRef = useRef(dayState);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualGroup = useRef(false);
  const busy = useRef(false);
  const reduceMotion = useReducedMotion();
  const autoGroup = lessonGroup(grade, events);
  const members = useMemo(() => groupStudents(students, grade, group), [students, grade, group]);
  const present = members.filter((s) => !dayState.absent.includes(s.id));
  const remaining = present.filter((s) => !dayState.drawn.includes(s.id));
  const label = group === "all" ? `Åk ${grade}` : group;

  function save(next: typeof dayState) {
    dayRef.current = next;
    setDayState(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setStorageError(false); }
    catch { setStorageError(true); }
  }

  function stop() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    busy.current = false;
    setSpinning(false);
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (open && !manualGroup.current) setGroup(autoGroup);
  }, [open, autoGroup]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true); setError(false);
    async function load() {
      const [profiles, directory] = await Promise.all([
        supabase.from("profiles").select("id,full_name").eq("class_grade", grade),
        supabase.rpc("admin_student_directory"),
      ]);
      if (cancelled) return;
      if (profiles.error || directory.error) { setError(true); setStudents([]); }
      else {
        const ids = new Set((directory.data ?? []).map((s) => s.user_id));
        setStudents((profiles.data ?? []).filter((s) => ids.has(s.id) && s.full_name?.trim()).map((s) => ({ id: s.id, name: s.full_name?.trim() ?? "" })));
      }
      setLoading(false);
    }
    void load().catch(() => { if (!cancelled) { setError(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, [open, grade, retry]);

  function changeOpen(next: boolean) {
    stop(); setDisplay(null); setReshuffled(false);
    if (next) {
      manualGroup.current = false;
      setGroup(lessonGroup(grade, events));
      try { save(parsePickerDay(localStorage.getItem(key), schoolDay())); }
      catch { save(parsePickerDay(null, schoolDay())); }
    }
    setOpen(next);
    if (!next) onClosed?.();
  }


  function draw() {
    if (busy.current || loading || error) return;
    const state = dayRef.current.day === schoolDay() ? dayRef.current : parsePickerDay(null, schoolDay());
    const result = drawStudent(members, state);
    if (!result) return;
    // Reserve the name immediately, including if the dialog closes mid-animation.
    save(result.state);
    setReshuffled(result.reshuffled);
    busy.current = true; setSpinning(true);
    const candidates = members.filter((s) => !state.absent.includes(s.id));
    const finish = () => { setBurst((v) => v + 1); setDisplay(result.student); setSpinning(false); busy.current = false; timer.current = null; };
    const names: PickerStudent[] = [];
    for (let i = 0; i < 34; i++) {
      const previous = names[names.length - 1];
      const choices = candidates.filter((s) => s.id !== previous?.id);
      const candidate = choices[Math.floor(Math.random() * choices.length)] ?? result.student;
      names.push(candidate);
    }
    // The preselected winner is the final stop; the visual reel never changes fairness.
    names.push(result.student);
    setReel(names);
    setSpinNumber(0);
    // Slot-machine ticker: fast at first, then slower until the winner lands.
    let i = 0;
    const tick = () => {
      i += 1;
      if (i >= names.length) { finish(); return; }
      setSpinNumber(i);
      timer.current = setTimeout(tick, pickerTickDelay(i, studio));
    };
    timer.current = setTimeout(tick, pickerTickDelay(0, studio));
  }

  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    if (!studio || keyboardPaused || listOpen || collapsed) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key.toLowerCase() !== "e" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "") || document.querySelector('[role="dialog"]')) return;
      e.preventDefault(); drawRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [studio, keyboardPaused, listOpen, collapsed]);

  const partyColor = spinning ? PARTY_COLORS[spinNumber % PARTY_COLORS.length] : display && burst ? PARTY_COLORS[burst % PARTY_COLORS.length] : undefined;
  const won = !spinning && !!display && burst > 0;
  if (studio) return <section className={`studio-draw${collapsed ? " studio-draw-collapsed" : ""}${won ? " studio-draw-won" : ""}`} style={partyColor ? { "--party": partyColor } as CSSProperties : undefined} aria-label="Glasspinneburken">
    <header className="studio-draw-head">
      <span>Glasspinneburken · {label}</span>
      <div>
        <button type="button" className="studio-btn" aria-label="Frånvaro och grupp" aria-expanded={listOpen} disabled={spinning} onClick={() => setListOpen((v) => !v)}><Users size={18} /></button>
        <button type="button" className="studio-btn" aria-label={collapsed ? "Visa glasspinneburken" : "Fäll ihop glasspinneburken"} disabled={spinning} onClick={() => { setCollapsed((v) => !v); setListOpen(false); }}>{collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</button>
      </div>
    </header>
    {!collapsed && <>
      <div className="studio-draw-name" aria-live={spinning ? "off" : "polite"} aria-atomic="true" data-testid="studio-drawn-name">
        <motion.span key={spinning ? spinNumber : won ? `won-${burst}` : "ready"} style={{ color: partyColor }} initial={reduceMotion ? false : spinning ? { y: -8, opacity: .45 } : won ? { scale: .55, rotate: -4 } : { scale: .97 }} animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }} transition={spinning ? { duration: .04 } : won ? { type: "spring", stiffness: 320, damping: 11 } : { duration: .2 }}>
          {loading ? "Hämtar elever…" : error ? "Kunde inte hämta eleverna" : spinning ? shownName(reel[spinNumber]) : shownName(display) ?? (present.length ? "Vems tur?" : "Ingen närvarande")}
        </motion.span>
      </div>
      <footer className="studio-draw-footer">
        <span role="status">{reshuffled ? "Ny omgång · " : ""}{present.length} närvarande · {remaining.length} kvar i burken</span>
        {error ? <button type="button" className="studio-btn" onClick={() => setRetry((v) => v + 1)}>Försök igen</button> : <button type="button" className="studio-btn studio-draw-button" onClick={(e) => { draw(); if (e.detail > 0) e.currentTarget.blur(); }} disabled={loading || spinning || !present.length}><Dices size={22} />{spinning ? "Drar en glasspinne…" : "Slumpa elev (E)"}</button>}
      </footer>
      {won && !reduceMotion && <div key={burst} className="studio-confetti" aria-hidden="true" data-testid="studio-confetti">
        {confetti.map((c, i) => <i key={i} style={{ "--x": `${c.x}px`, "--y": `${c.y}px`, "--r": `${c.rotate}deg`, "--d": `${c.delay}ms`, background: c.color, width: c.size, height: c.size * c.ratio, borderRadius: c.round ? "50%" : 2 } as CSSProperties} />)}
      </div>}
      {storageError && <p role="alert">Drag och frånvaro kan inte sparas på den här enheten.</p>}
    </>}
    {listOpen && <aside className="studio-draw-list" role="dialog" aria-label="Frånvaro och grupp" onKeyDown={(e) => { if (e.key === "Escape") setListOpen(false); }}>
      <div className="studio-draw-list-head"><strong>Frånvaro och grupp</strong><button type="button" className="studio-btn" aria-label="Stäng frånvarolistan" onClick={() => setListOpen(false)}><X size={18} /></button></div>
      {grade === 8 && <label>Grupp <select value={group} onChange={(e) => { manualGroup.current = true; setGroup(e.target.value as PickerGroup); setDisplay(null); setReshuffled(false); }}><option value="all">Hela klassen</option><option value="8A">8A</option><option value="8B">8B</option></select></label>}
      <button type="button" className="studio-btn" onClick={() => { save({ ...dayRef.current, drawn: dayRef.current.drawn.filter((id) => !members.some((s) => s.id === id)) }); setDisplay(null); setReshuffled(false); }}><RotateCcw size={16} /> Lägg tillbaka gruppens glasspinnar</button>
      <p>Markera frånvarande elever</p>
      {members.map((s) => <label key={s.id}><input type="checkbox" checked={dayState.absent.includes(s.id)} onChange={(e) => save({ ...dayRef.current, absent: e.target.checked ? [...dayRef.current.absent, s.id] : dayRef.current.absent.filter((id) => id !== s.id) })} />{s.name}{dayState.drawn.includes(s.id) && <Check size={16} aria-label="Redan dragen" />}</label>)}
    </aside>}
  </section>;

  const Title = standalone ? "h2" : DialogTitle;
  const Description = standalone ? "p" : DialogDescription;
  const content = <>
        <header className="shrink-0 pr-10">
          <Title className="font-sora text-xl sm:text-2xl">Glasspinneburken · {label}</Title>
          <Description className="mt-2">{present.length} närvarande · {remaining.length} kvar i burken</Description>
        </header>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {grade === 8 && <Tabs value={group} onValueChange={(value) => {
            if (spinning) return;
            manualGroup.current = true; setGroup(value as PickerGroup); setDisplay(null); setReshuffled(false);
          }}>
            <TabsList className="h-12">
              <TabsTrigger className="h-10" value="8A" disabled={spinning}>8A</TabsTrigger>
              <TabsTrigger className="h-10" value="8B" disabled={spinning}>8B</TabsTrigger>
              <TabsTrigger className="h-10" value="all" disabled={spinning}>Hela klassen</TabsTrigger>
            </TabsList>
          </Tabs>}
          <Button variant="outline" className="h-12" aria-expanded={listOpen} onClick={() => setListOpen((v) => !v)}><Users /> Frånvaro & elever</Button>
          <Button variant="ghost" size="icon" className="h-12 w-12" title="Lägg tillbaka gruppens glasspinnar" aria-label="Lägg tillbaka gruppens glasspinnar" disabled={spinning || loading} onClick={() => {
            save({ ...dayRef.current, drawn: dayRef.current.drawn.filter((id) => !members.some((s) => s.id === id)) });
            setDisplay(null); setReshuffled(false);
          }}><RotateCcw /></Button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
          <section className="flex min-h-52 min-w-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto py-5 text-center" aria-label="Slumpat elevnamn">
            {loading ? <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" /> Hämtar elever…</div>
              : error ? <div role="alert" className="space-y-4"><p className="text-destructive">Kunde inte hämta eleverna.</p><Button variant="outline" onClick={() => setRetry((v) => v + 1)}><RotateCcw /> Försök igen</Button></div>
              : students.length === 0 ? <p className="text-muted-foreground">Inga elever är kopplade till Åk {grade} i klasslistan.</p>
              : <>
                <Dices className={`h-12 w-12 shrink-0 text-primary ${spinning ? "motion-safe:animate-bounce" : ""}`} aria-hidden="true" />
                <div className="relative h-40 w-full shrink-0 overflow-hidden border-y-2 border-primary/30 sm:h-52" aria-label={spinning ? "Namnen snurrar" : undefined}>
                  {spinning ? <div aria-hidden="true" className="flex h-full items-center justify-center px-3">
                    <motion.p key={spinNumber} initial={reduceMotion ? false : { y: "-60%", opacity: 0.4 }} animate={{ y: "0%", opacity: 1 }} transition={{ duration: 0.04 }} className="w-full break-words font-sora text-3xl font-bold leading-tight text-foreground [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">{shownName(reel[spinNumber])}</motion.p>
                  </div> : <div className="flex h-full items-center justify-center px-3" aria-live="polite" aria-atomic="true">
                    <motion.p key={display?.id ?? "ready"} initial={reduceMotion || !display ? false : { scale: 0.94 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 240, damping: 16 }} className={`w-full break-words font-sora text-3xl font-bold leading-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl ${display ? "text-accent" : "text-foreground"}`}>
                      {shownName(display) ?? (present.length ? "Vems tur?" : "Ingen närvarande")}
                    </motion.p>
                  </div>}
                  {spinning && <>
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-background to-transparent" />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-background to-transparent" />
                  </>}
                </div>
                <p className="min-h-6 text-sm text-muted-foreground">{spinning ? "…" : reshuffled ? "Alla har fått en tur · ny omgång" : display ? "Din tur!" : ""}</p>
              </>}
          </section>
          {listOpen && <aside className="max-h-[32dvh] shrink-0 overflow-y-auto border-t border-border pt-3 md:max-h-none md:w-72 md:border-l md:border-t-0 md:pl-4 md:pt-0" aria-label="Frånvarolista">
            <h3 className="mb-3 font-sora text-sm font-semibold">Frånvarande idag</h3>
            {members.map((s) => <label key={s.id} className="flex min-h-12 cursor-pointer items-center gap-3 border-b border-border/50 py-2 text-sm">
              <Checkbox disabled={spinning} checked={dayState.absent.includes(s.id)} aria-label={`${s.name} frånvarande`} onCheckedChange={(checked) => save({ ...dayRef.current, absent: checked === true ? [...dayRef.current.absent, s.id] : dayRef.current.absent.filter((id) => id !== s.id) })} />
              <span className={`min-w-0 flex-1 break-words ${dayState.absent.includes(s.id) ? "text-muted-foreground line-through" : "text-foreground"}`}>{s.name}</span>
              {dayState.drawn.includes(s.id) && <Check className="h-4 w-4 shrink-0 text-primary" aria-label="Redan dragen" />}
            </label>)}
          </aside>}
        </div>
        <footer className="flex shrink-0 flex-col items-center gap-2 border-t border-border pt-4">
          {storageError && <p role="status" className="text-sm text-destructive">Drag och frånvaro kan inte sparas på den här enheten.</p>}
          <Button size="lg" className="h-16 w-full max-w-md text-xl" onClick={draw} disabled={loading || error || spinning || present.length === 0}><Dices />{spinning ? "Drar en glasspinne…" : remaining.length === 0 && present.length ? "Blanda om & slumpa elev" : "Slumpa elev"}</Button>
        </footer>
      </>;

  if (standalone) return <>
    {!open && <button type="button" onClick={() => changeOpen(true)} title="Glasspinne-snurr" aria-label="Glasspinne-snurr" className="fixed bottom-[18px] left-[18px] z-[2147483646] flex min-h-[60px] items-center justify-center gap-3 rounded-full bg-[rgba(12,35,64,.85)] px-5 font-sora text-base font-semibold text-white shadow-lg transition-opacity hover:opacity-100 focus-visible:opacity-100">
      <Dices className="h-7 w-7" aria-hidden="true" />
      Glasspinne-snurr
    </button>}
    {open && <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/70" onKeyDown={(e) => { if (e.key === "Escape") changeOpen(false); }} onMouseDown={(e) => { if (e.target === e.currentTarget) changeOpen(false); }}>
      <div role="dialog" aria-modal="true" aria-label={`Glasspinneburken · ${label}`} className="relative flex h-[94dvh] w-[96vw] max-w-6xl flex-col gap-4 overflow-hidden rounded-lg p-4 sm:p-8 border bg-background text-foreground shadow-lg">
        <button type="button" onClick={() => changeOpen(false)} aria-label="Stäng" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-sm opacity-70 hover:opacity-100"><X className="h-4 w-4" /></button>
        {content}
      </div>
    </div>}
  </>;

  return <>
    <Button variant="outline" size="sm" className="h-11 gap-2" onClick={() => changeOpen(true)} title="Slumpa elev">
      <Dices aria-hidden="true" /> Slumpa elev
    </Button>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="flex h-[94dvh] w-[96vw] max-w-6xl flex-col gap-4 overflow-hidden rounded-lg p-4 sm:p-8 [&>button:last-child]:h-9 [&>button:last-child]:w-9 [&>button:last-child]:flex [&>button:last-child]:items-center [&>button:last-child]:justify-center">
        {content}
      </DialogContent>
    </Dialog>
  </>;
}
