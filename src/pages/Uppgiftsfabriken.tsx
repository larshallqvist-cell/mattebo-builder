import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useWorksheetTemplates } from "@/hooks/useWorksheetTemplates";
import ControlPanel from "@/components/uppgiftsfabriken/ControlPanel";
import WorksheetPages from "@/components/uppgiftsfabriken/WorksheetPages";
import { PAGE, PX_PER_MM, defaultConfig, generateWorksheet, parseConfig, type WorksheetConfig } from "@/lib/uppgiftsfabriken";

const STORAGE_KEY = "mattebo_uppgiftsfabriken";
const load = (): WorksheetConfig => {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? parseConfig(JSON.parse(raw)) : defaultConfig(); } catch { return defaultConfig(); }
};
const sv = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Uppgiftsfabriken – teacher-only worksheet builder. Tasks are generated in
 * the browser from the settings; only the teacher's own templates are stored.
 */
const Uppgiftsfabriken = () => {
  const { user, isAdmin, accessStatus, loading } = useAuth();
  const allowed = Boolean(user) && accessStatus === "approved" && isAdmin;
  const { toast } = useToast();
  const [config, setConfig] = useState<WorksheetConfig>(load);
  const [printing, setPrinting] = useState<"tasks" | "facit" | "all">("all");
  const [pages, setPages] = useState({ tasks: 0, facit: 0 });
  const [zoom, setZoom] = useState(1);
  const preview = useRef<HTMLDivElement>(null);
  const { list, save, remove } = useWorksheetTemplates(user?.id, allowed);
  const sheet = useMemo(() => generateWorksheet(config), [config]);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch { /* private mode: the sheet still works */ } }, [config]);
  useEffect(() => {
    const el = preview.current;
    if (!el) return;
    const fit = () => setZoom(Math.min(1, el.clientWidth / (PAGE.width * PX_PER_MM)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [allowed]);
  const onPages = useCallback((p: { tasks: number; facit: number }) => setPages((prev) => (prev.tasks === p.tasks && prev.facit === p.facit ? prev : p)), []);

  if (loading || accessStatus === "loading" || (user && accessStatus === null)) {
    return <div className="flex h-screen items-center justify-center bg-background"><p className="text-muted-foreground">Laddar…</p></div>;
  }
  if (!allowed) return <Navigate to="/" replace />;

  const print = (what: "tasks" | "facit" | "all") => { flushSync(() => setPrinting(what)); window.print(); };
  const manual = sheet.tasks.filter((t) => t.manual).length;

  return (
    <div className="uf-root min-h-screen bg-background text-foreground" data-print={printing}>
      <style>{"@page { size: A4; margin: 0; }"}</style>
      <header className="uf-screen flex flex-wrap items-center gap-3 border-b border-border/60 px-4 py-3">
        <Link to="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Lärarpanelen</Link>
        <h1 className="font-sora text-xl font-bold">Uppgiftsfabriken</h1>
        <p className="text-sm text-muted-foreground">Skapa arbetsblad med facit – nya uppgifter varje gång.</p>
      </header>
      <div className="uf-main lg:grid lg:grid-cols-[400px_minmax(0,1fr)]">
        <aside className="uf-screen border-b border-border/60 p-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <ControlPanel
            config={config} onChange={setConfig} onPrint={print}
            templates={list.data ?? []} templatesError={list.isError} saving={save.isPending}
            onSaveTemplate={(name) => save.mutate({ name, config }, {
              onSuccess: () => toast({ title: "Mallen är sparad", description: name }),
              onError: () => toast({ title: "Mallen kunde inte sparas", description: "Försök igen om en stund.", variant: "destructive" }),
            })}
            onDeleteTemplate={(t) => remove.mutate(t.id, {
              onSuccess: () => toast({ title: "Mallen togs bort", description: t.name }),
              onError: () => toast({ title: "Mallen kunde inte tas bort", variant: "destructive" }),
            })}
          />
        </aside>
        <main className="min-w-0 p-4">
          <div className="uf-screen mb-4 space-y-2">
            <p className="text-sm text-muted-foreground" data-testid="uf-summary">
              {sv(sheet.tasks.length, "uppgift", "uppgifter")} · {sv(pages.tasks, "sida", "sidor")}
              {pages.facit > 0 && ` + ${sv(pages.facit, "sida", "sidor")} facit`}
              {manual > 0 && ` · ${sv(manual, "uppgift", "uppgifter")} bedöms av läraren`}
            </p>
            {config.subtopics.length === 0 && <p role="alert" className="rounded-md border border-accent/50 bg-accent/10 p-3 text-sm">Välj minst ett delmoment för att skapa uppgifter.</p>}
            {config.subtopics.length > 0 && sheet.missing > 0 && (
              <p role="alert" className="rounded-md border border-accent/50 bg-accent/10 p-3 text-sm">
                Det gick att skapa {sv(sheet.tasks.length, "unik uppgift", "unika uppgifter")} av {sheet.requested} med det här urvalet. Välj fler delmoment eller en annan fördelning för att få fler.
              </p>
            )}
          </div>
          <div ref={preview}>
            <WorksheetPages config={config} tasks={sheet.tasks} zoom={zoom} onPages={onPages} />
          </div>
        </main>
      </div>
    </div>
  );
};
export default Uppgiftsfabriken;
