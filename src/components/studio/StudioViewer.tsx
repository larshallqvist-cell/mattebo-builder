import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCalendarEvents } from "@/hooks/useCalendarEvents";
import { useToast } from "@/hooks/use-toast";
import { TeacherPicker } from "@/components/StudentPicker";
import MathText from "@/components/studio/MathText";
import TreeDiagram from "@/components/studio/TreeDiagram";
import {
  DEFAULT_SETTINGS, SETTINGS_KEY, SIZE, TOP, describePresentation, initialViewerState, keyAction, parseSettings, revealOf, stepLabel, viewerReduce,
  type StudioPresentation, type StudioSettings, type ViewerAction,
} from "@/lib/studio";

type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
const isFullscreen = () => Boolean(document.fullscreenElement ?? (document as FsDoc).webkitFullscreenElement);
const leaveFullscreen = () => {
  if (!isFullscreen()) return;
  try {
    if (document.exitFullscreen) void document.exitFullscreen().catch(() => {});
    else (document as FsDoc).webkitExitFullscreen?.();
  } catch { /* already left */ }
};

/** The projection view: light, left-aligned math with free whiteboard space to the right. */
const StudioViewer = ({ presentation, backTo }: { presentation: StudioPresentation; backTo: string }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { events } = useCalendarEvents(presentation.grade);
  const { slides } = presentation;
  const [state, setState] = useState(initialViewerState);
  const [settings, setSettings] = useState<StudioSettings>(() => {
    try { return parseSettings(localStorage.getItem(SETTINGS_KEY)); } catch { return DEFAULT_SETTINGS; }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(() => {
    try { return localStorage.getItem("matteboStudioPickerVisible") !== "false"; } catch { return true; }
  });
  const settingsOpenRef = useRef(false);
  settingsOpenRef.current = settingsOpen;
  const cardRef = useRef<HTMLElement>(null);
  const slide = slides[state.index];

  const act = useCallback((action: ViewerAction) => setState((s) => viewerReduce(s, action, slides)), [slides]);

  // Buttons clicked with mouse or finger give focus back, so the space bar keeps meaning "next".
  const press = (action: ViewerAction) => (e: MouseEvent<HTMLButtonElement>) => {
    act(action);
    if (e.detail > 0) e.currentTarget.blur();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || settingsOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      // The student picker (or any other dialog) owns the keyboard while it is open.
      if (document.querySelector('[role="dialog"]')) return;
      if ((tag === "BUTTON" || tag === "A") && (e.key === " " || e.key === "Enter")) return;
      const action = keyAction(e.key);
      if (!action) return;
      e.preventDefault();
      act(action);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [act]);

  useEffect(() => {
    const before = document.title;
    document.title = `${presentation.title} · Lektion ${presentation.lesson} · Mattebo Studio`;
    return () => {
      document.title = before;
      leaveFullscreen();
    };
  }, [presentation.title, presentation.lesson]);

  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0;
  }, [state.index]);

  // A newly revealed step is never left below the edge of the card.
  useEffect(() => {
    const card = cardRef.current;
    if (card && (state.steps > 0 || state.answer) && card.scrollHeight > card.clientHeight) card.scrollTop = card.scrollHeight;
  }, [state.steps, state.answer, state.hint]);

  const updateSettings = (next: StudioSettings) => {
    setSettings(next);
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch { /* storage may be disabled */ }
  };

  const updatePickerVisible = (visible: boolean) => {
    setPickerVisible(visible);
    try { localStorage.setItem("matteboStudioPickerVisible", String(visible)); } catch { /* optional preference */ }
  };

  const toggleFullscreen = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail > 0) e.currentTarget.blur();
    if (isFullscreen()) return leaveFullscreen();
    const root = document.documentElement as FsEl;
    try {
      if (root.requestFullscreen) void root.requestFullscreen().catch(() => toast({ title: "Helskärm kunde inte öppnas", description: "Använd webbläsarens helskärmskommando." }));
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      else toast({ title: "Helskärm kunde inte öppnas", description: "Använd webbläsarens helskärmskommando." });
    } catch {
      toast({ title: "Helskärm kunde inte öppnas", description: "Använd webbläsarens helskärmskommando." });
    }
  };

  if (!slide) return null;
  const { treeLevels, textSteps } = revealOf(slide, state.steps);
  const vars = { "--studio-top": `${settings.top}dvh`, "--studio-math": `clamp(24px, ${settings.size}vw, 80px)` } as CSSProperties;

  return (
    <main className={`studio-viewer${state.blank ? " studio-blank" : ""}`} style={vars} data-testid="studio-viewer">
      {user && pickerVisible && <div className={`studio-top-picker${settings.top <= 20 ? " studio-top-picker-tight" : ""}`}>
        <TeacherPicker key={`${user.id}-${presentation.grade}`} studio keyboardPaused={settingsOpen} grade={presentation.grade} events={events} teacherId={user.id} />
      </div>}
      <header className="studio-head">
        <div className="studio-eyebrow">Mattebo · {describePresentation(presentation)}</div>
        <h1>{presentation.title}</h1>
      </header>
      <section className="studio-stage">
        <article ref={cardRef} key={state.index} className={`studio-card studio-fade${slide.tree ? " studio-has-tree" : ""}${textSteps > 0 ? " studio-solving" : ""}`} aria-live="polite">
          <div className="studio-number">{state.index + 1} av {slides.length} · {slide.label}</div>
          <div className="studio-question" data-testid="studio-question"><MathText rich={slide.question} /></div>
          {slide.tree && treeLevels > 0 && <TreeDiagram tree={slide.tree} shown={treeLevels} />}
          <div className="studio-reveal">
            {state.hint && slide.hint && <p className="studio-hint" data-testid="studio-hint"><MathText rich={slide.hint} /></p>}
            {slide.steps.slice(0, textSteps).map((step, i) => (
              <p key={i} data-testid="studio-step">
                {stepLabel(i, slide.steps.length) && <span className="studio-step-no">{stepLabel(i, slide.steps.length)}</span>}
                <MathText rich={step} />
              </p>
            ))}
            {state.answer && <p className="studio-answer" data-testid="studio-answer">Svar: <MathText rich={slide.answer} /></p>}
          </div>
        </article>
      </section>
      <nav className="studio-controls" aria-label="Styr genomgången">
        <Link to={backTo} className="studio-btn">Bibliotek</Link>
        <button type="button" className="studio-btn" onClick={press("prev")} disabled={state.index === 0} aria-label="Föregående bild">←</button>
        <button type="button" className="studio-btn" onClick={press("next")} disabled={state.index === slides.length - 1}>Nästa →</button>
        <button type="button" className="studio-btn" onClick={press("hint")} disabled={!slide.hint} aria-pressed={state.hint}>Ledtråd (L)</button>
        <button type="button" className="studio-btn" onClick={press("solution")}>Lösning (S)</button>
        <button type="button" className="studio-btn" onClick={press("answer")} aria-pressed={state.answer}>Facit (F)</button>
        <button type="button" className="studio-btn" onClick={press("blank")} aria-pressed={state.blank}>Tom tavla (B)</button>
        <span className="studio-spacer" />
        <button type="button" className="studio-btn" onClick={() => updatePickerVisible(!pickerVisible)} aria-pressed={pickerVisible}>Glasspinne-snurr</button>
        <button type="button" className="studio-btn" onClick={() => setSettingsOpen((o) => !o)} aria-expanded={settingsOpen}>Inställningar</button>
        <button type="button" className="studio-btn" onClick={toggleFullscreen}>Helskärm</button>
      </nav>
      {settingsOpen && (
        <aside className="studio-settings" aria-label="Whiteboardinställningar">
          <strong>Whiteboardinställningar</strong>
          <label className="studio-picker-setting"><input type="checkbox" checked={pickerVisible} onChange={(e) => updatePickerVisible(e.target.checked)} /> Visa glasspinneburken</label>
          <label>
            Fri höjd upptill: <output>{settings.top}%</output>
            <input aria-label="Fri höjd upptill" type="range" min={TOP.min} max={TOP.max} value={settings.top} onChange={(e) => updateSettings({ ...settings, top: Number(e.target.value) })} />
          </label>
          <label>
            Textstorlek: <output>{settings.size.toFixed(1).replace(".", ",")} vw</output>
            <input aria-label="Textstorlek" type="range" min={SIZE.min} max={SIZE.max} step={SIZE.step} value={settings.size} onChange={(e) => updateSettings({ ...settings, size: Number(e.target.value) })} />
          </label>
          <div className="studio-settings-actions">
            <button type="button" className="studio-btn" onClick={() => updateSettings(DEFAULT_SETTINGS)}>Återställ</button>
            <button type="button" className="studio-btn" onClick={() => setSettingsOpen(false)}>Stäng</button>
          </div>
        </aside>
      )}
    </main>
  );
};

export default StudioViewer;
