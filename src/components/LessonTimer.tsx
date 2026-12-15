import { useState, useEffect, useMemo } from "react";
import { useCalendarEvents } from "@/hooks/useCalendarEvents";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";

interface LessonTimerProps {
  grade: number;
  size?: number;
  /** Hide the clock label below the dial (used in the compact header variant) */
  hideClock?: boolean;
}

const DEFAULT_SIZE = 60;
const SVG_SIZE = 60;
const CENTER = SVG_SIZE / 2;
const RADIUS = 24;

/** Build an SVG arc/pie-slice path from 12-o'clock, going clockwise */
function piePath(fraction: number): string {
  if (fraction <= 0) return "";
  if (fraction >= 1) {
    // Full circle
    return `M ${CENTER},${CENTER - RADIUS}
            A ${RADIUS},${RADIUS} 0 1,1 ${CENTER},${CENTER + RADIUS}
            A ${RADIUS},${RADIUS} 0 1,1 ${CENTER},${CENTER - RADIUS} Z`;
  }
  const angle = fraction * 2 * Math.PI;
  const x = CENTER + RADIUS * Math.sin(angle);
  const y = CENTER - RADIUS * Math.cos(angle);
  const largeArc = fraction > 0.5 ? 1 : 0;
  return `M ${CENTER},${CENTER}
          L ${CENTER},${CENTER - RADIUS}
          A ${RADIUS},${RADIUS} 0 ${largeArc},1 ${x},${y}
          Z`;
}

const LessonTimer = ({ grade, size = DEFAULT_SIZE, hideClock = false }: LessonTimerProps) => {
  const { upcomingEvents } = useCalendarEvents(grade);
  const [now, setNow] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const currentLesson = useMemo(() => {
    return upcomingEvents.find(
      (e) => e.date.getTime() <= now && e.endDate.getTime() > now
    ) ?? null;
  }, [upcomingEvents, now]);

  if (!currentLesson) return null;

  const start = currentLesson.date.getTime();
  const end = currentLesson.endDate.getTime();
  const total = end - start;
  const remaining = Math.max(0, end - now);
  const fraction = total > 0 ? remaining / total : 0;

  const remainingSec = Math.ceil(remaining / 1000);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const isUrgent = mins < 5 && remaining > 0;
  const isDone = remaining <= 0;

  const timeDisplay = isDone
    ? "Slut!"
    : mins >= 10
      ? `${mins} min`
      : `${mins}:${secs.toString().padStart(2, "0")}`;

  // Current clock time
  const clockStr = new Date(now).toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const dial = (
    <svg viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} className="w-full h-full" aria-hidden="true">
      <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="white" stroke="hsl(var(--border))" strokeWidth="1.5" />
      <path d={piePath(fraction)} fill={isUrgent ? "hsl(0 80% 50%)" : "hsl(0 70% 55%)"} />
    </svg>
  );

  return (
    <Dialog open={expanded} onOpenChange={setExpanded}>
    <DialogPrimitive.Trigger asChild>
    <button type="button" aria-label="Förstora lektionstimern" title="Förstora lektionstimern"
      className="flex flex-col items-center justify-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div
        className={`relative ${isUrgent ? "animate-pulse" : ""}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} className="w-full h-full">
          {/* White background circle */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="white"
            stroke="hsl(var(--border))"
            strokeWidth="1.5"
          />
          {/* Red pie wedge */}
          <path
            d={piePath(fraction)}
            fill={isUrgent ? "hsl(0 80% 50%)" : "hsl(0 70% 55%)"}
            style={{
              filter: isUrgent
                ? "drop-shadow(0 0 6px hsl(0 80% 50% / 0.6))"
                : undefined,
            }}
          />
        </svg>
        {/* Time digits in center */}
        <span
          className={`absolute inset-0 flex items-center justify-center font-bold tabular-nums ${
            size >= 100 ? 'text-base' : size >= 56 ? 'text-sm' : 'text-xs'
          } text-white`}
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.7), 0 0 6px rgba(0,0,0,0.4)' }}
        >
          {timeDisplay}
        </span>
      </div>
      {!hideClock && (
        <span className={`${size >= 100 ? 'text-xs' : 'text-[10px]'} text-muted-foreground font-mono leading-tight`}>
          {clockStr}
        </span>
      )}
    </button>
    </DialogPrimitive.Trigger>
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className="fixed z-50 flex flex-col items-center justify-center rounded-2xl border bg-background text-foreground shadow-2xl"
        style={{ inset: "3dvh 3vw", padding: "clamp(12px, 2vw, 32px)" }}
      >
        <DialogTitle className="sr-only">Lektionstimer</DialogTitle>
        <DialogDescription className="sr-only">Återstående lektionstid. Stäng med knappen eller Escape för att återgå till klassidan.</DialogDescription>
        <DialogClose className="absolute right-3 top-3 flex min-h-12 min-w-12 items-center justify-center rounded-full bg-muted text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Stäng stor timer">
          <X className="h-6 w-6" aria-hidden="true" />
        </DialogClose>
        <div className={isUrgent ? "motion-safe:animate-pulse" : ""} data-testid="large-timer-dial"
          style={{ width: "min(88vw, 70dvh)", height: "min(88vw, 70dvh)", flexShrink: 0 }}>
          {dial}
        </div>
        <div role="timer" className="text-center font-bold tabular-nums leading-none" style={{ fontSize: "clamp(40px, min(10vw, 9dvh), 140px)" }}>
          {timeDisplay}
        </div>
        <p className="mt-3 text-center text-muted-foreground" style={{ fontSize: "clamp(14px, 2.5dvh, 28px)" }}>kvar av lektionen</p>
      </DialogPrimitive.Content>
    </DialogPortal>
    </Dialog>
  );
};

export default LessonTimer;
