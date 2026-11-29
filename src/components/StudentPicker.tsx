import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Dices, Loader2, RotateCcw, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { CalendarEvent } from "@/hooks/useCalendarEvents";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { drawStudent, groupStudents, lessonGroup, parsePickerDay, schoolDay, type PickerGroup, type PickerStudent } from "@/lib/studentPicker";

export default function StudentPicker({ grade, events }: { grade: number; events: CalendarEvent[] }) {
  const { isAdmin, user } = useAuth();
  // Hide in student preview too; database access still enforces the real role.
  if (!isAdmin || !user) return null;
  return <TeacherPicker key={`${user.id}-${grade}`} grade={grade} events={events} teacherId={user.id} />;
}

function TeacherPicker({ grade, events, teacherId }: { grade: number; events: CalendarEvent[]; teacherId: string }) {
  const [open, setOpen] = useState(false);
  const [students, setStudents] = useState<PickerStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [group, setGroup] = useState<PickerGroup>("all");
  const [listOpen, setListOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [display, setDisplay] = useState<PickerStudent | null>(null);
  const [reshuffled, setReshuffled] = useState(false);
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
    let step = 0;
    const finish = () => { setDisplay(result.student); setSpinning(false); busy.current = false; timer.current = null; };
    if (reduceMotion) { finish(); return; }
    const roll = () => {
      const candidate = candidates[Math.floor(Math.random() * candidates.length)];
      setDisplay(candidate ?? result.student);
      step++;
      timer.current = setTimeout(step < 13 ? roll : finish, 55 + step * 9);
    };
    roll();
  }

  return <>
    <Button variant="outline" size="sm" className="h-11 gap-2" onClick={() => changeOpen(true)} title="Slumpa elev">
      <Dices aria-hidden="true" /> Slumpa elev
    </Button>
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="flex h-[94dvh] w-[96vw] max-w-6xl flex-col gap-4 overflow-hidden rounded-lg p-4 sm:p-8 [&>button:last-child]:h-9 [&>button:last-child]:w-9 [&>button:last-child]:flex [&>button:last-child]:items-center [&>button:last-child]:justify-center">
        <header className="shrink-0 pr-10">
          <DialogTitle className="font-sora text-xl sm:text-2xl">Glasspinneburken · {label}</DialogTitle>
          <DialogDescription className="mt-2">{present.length} närvarande · {remaining.length} kvar i burken</DialogDescription>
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
                <div className="flex min-h-32 w-full items-center justify-center" aria-live={spinning ? "off" : "polite"} aria-atomic="true">
                  <AnimatePresence mode="wait">
                    <motion.p key={display?.id ?? "ready"} initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: spinning ? 0.04 : 0.25 }} className="w-full break-words px-2 font-sora text-4xl font-bold leading-tight text-foreground [overflow-wrap:anywhere] sm:text-6xl lg:text-7xl">
                      {display?.name ?? (present.length ? "Vems tur?" : "Ingen närvarande")}
                    </motion.p>
                  </AnimatePresence>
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
      </DialogContent>
    </Dialog>
  </>;
}