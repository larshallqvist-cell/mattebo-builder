import { useState } from "react";
import { Dices, Printer, Save, Trash2 } from "lucide-react";
import { CHAPTER_SUBTITLES } from "@/config/app";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  AREAS, BOOKS, BOOK_FOR_GRADE, DIST_PRESETS, GRADES, LEVELS, MAX_TASKS, levelCounts, levelPercents, newSeed, parseConfig, subtopicsFor,
  type Level, type WorksheetConfig,
} from "@/lib/uppgiftsfabriken";
import type { WorksheetTemplate } from "@/hooks/useWorksheetTemplates";

const LEVEL_HELP: Record<Level, string> = { E: "Grundläggande begrepp och rutinmetoder", C: "Flera steg och metodval", A: "Resonemang, omvända problem, felanalys", Extra: "Särskilt utmanande problem" };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3 border-t border-border/60 pt-4 first:border-t-0 first:pt-0">
    <h2 className="font-sora text-sm font-semibold uppercase tracking-wide text-accent">{title}</h2>
    {children}
  </section>
);

function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="space-y-1.5" role="group" aria-label={label}>
      <p className="text-sm font-medium text-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <Button key={String(o.value)} type="button" size="sm" variant={o.value === value ? "default" : "outline"} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</Button>
        ))}
      </div>
    </div>
  );
}

interface Props {
  config: WorksheetConfig;
  onChange: (c: WorksheetConfig) => void;
  onPrint: (what: "tasks" | "facit" | "all") => void;
  templates: WorksheetTemplate[];
  templatesError: boolean;
  saving: boolean;
  onSaveTemplate: (name: string) => void;
  onDeleteTemplate: (t: WorksheetTemplate) => void;
}

const ControlPanel = ({ config, onChange, onPrint, templates, templatesError, saving, onSaveTemplate, onDeleteTemplate }: Props) => {
  const [templateName, setTemplateName] = useState("");
  const set = (patch: Partial<WorksheetConfig>) => onChange({ ...config, ...patch });
  const available = subtopicsFor(config.grade);
  const counts = levelCounts(config.count, config.dist), percents = levelPercents(config.dist);
  const chapters = CHAPTER_SUBTITLES[config.grade as keyof typeof CHAPTER_SUBTITLES] ?? {};
  const toggle = (ids: string[], on: boolean) => set({ subtopics: on ? [...new Set([...config.subtopics, ...ids])] : config.subtopics.filter((s) => !ids.includes(s)) });

  return (
    <div className="space-y-5">
      <Section title="Blad">
        <div className="space-y-1.5">
          <Label htmlFor="uf-title">Rubrik</Label>
          <Input id="uf-title" value={config.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} />
        </div>
        <Choice label="Årskurs" value={config.grade} options={GRADES.map((g) => ({ value: g as number, label: `Åk ${g}` }))}
          onChange={(grade) => onChange(parseConfig({ ...config, grade, book: BOOK_FOR_GRADE[grade], chapter: 0 }))} />
        <Choice label="Lärobok" value={config.book} options={BOOKS.map((b) => ({ value: b, label: b }))} onChange={(book) => set({ book })} />
        <div className="space-y-1.5">
          <Label htmlFor="uf-chapter">Kapitel</Label>
          <select id="uf-chapter" value={config.chapter} onChange={(e) => set({ chapter: Number(e.target.value) })}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground">
            <option value={0}>Inget kapitel på bladet</option>
            {Object.entries(chapters).map(([n, name]) => <option key={n} value={n}>{n}. {name}</option>)}
          </select>
        </div>
      </Section>

      <Section title="Områden och delmoment">
        {AREAS.map((area) => {
          const subs = available.filter((s) => s.area === area.id), ids = subs.map((s) => s.id);
          const picked = ids.filter((id) => config.subtopics.includes(id)).length;
          return (
            <fieldset key={area.id} className="space-y-1.5">
              <legend className="mb-1 flex w-full items-center gap-2">
                <Checkbox id={`uf-area-${area.id}`} checked={picked === ids.length ? true : picked > 0 ? "indeterminate" : false} onCheckedChange={(v) => toggle(ids, v === true)} />
                <Label htmlFor={`uf-area-${area.id}`} className="font-semibold">{area.name}</Label>
                <span className="ml-auto text-xs text-muted-foreground">{picked} av {ids.length}</span>
              </legend>
              {subs.map((s) => (
                <div key={s.id} className="ml-6 flex items-center gap-2">
                  <Checkbox id={`uf-${s.id}`} checked={config.subtopics.includes(s.id)} onCheckedChange={(v) => toggle([s.id], v === true)} />
                  <Label htmlFor={`uf-${s.id}`} className="text-sm font-normal leading-snug">{s.name}</Label>
                </div>
              ))}
            </fieldset>
          );
        })}
      </Section>

      <Section title="Antal och svårighetsgrad">
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="uf-count">Antal uppgifter (1–{MAX_TASKS})</Label>
            <Input id="uf-count" type="number" inputMode="numeric" min={1} max={MAX_TASKS} className="w-28" value={config.count}
              onChange={(e) => set({ count: Math.min(MAX_TASKS, Math.max(1, Math.round(Number(e.target.value) || 1))) })} />
          </div>
          {[10, 20, 40].map((n) => <Button key={n} type="button" size="sm" variant="outline" onClick={() => set({ count: n })}>{n}</Button>)}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Färdiga fördelningar">
          {DIST_PRESETS.map((p) => <Button key={p.name} type="button" size="sm" variant="outline" onClick={() => set({ dist: { ...p.dist } })}>{p.name}</Button>)}
        </div>
        {LEVELS.map((l) => (
          <div key={l} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span><b>{l}</b> <span className="text-xs text-muted-foreground">{LEVEL_HELP[l]}</span></span>
              <span className="shrink-0 tabular-nums" data-testid={`uf-share-${l}`}>{percents[l]} % · {counts[l]} st</span>
            </div>
            <Slider aria-label={`Andel ${l}-uppgifter`} min={0} max={100} step={5} value={[config.dist[l]]} onValueChange={([v]) => set({ dist: { ...config.dist, [l]: v } })} />
          </div>
        ))}
        <Choice label="Ordning" value={config.order} options={[{ value: "stigande", label: "Stigande svårighet" }, { value: "slump", label: "Slumpmässig" }]} onChange={(order) => set({ order })} />
      </Section>

      <Section title="Layout">
        <Choice label="Spalter" value={config.columns} options={[1, 2, 3].map((c) => ({ value: c as 1 | 2 | 3, label: String(c) }))} onChange={(columns) => set({ columns })} />
        <Choice label="Under varje uppgift" value={config.answerSpace}
          options={[{ value: "svar", label: "Svarsruta" }, { value: "utrakning", label: "Plats för uträkning" }, { value: "ingen", label: "Ingenting" }]} onChange={(answerSpace) => set({ answerSpace })} />
        {config.answerSpace === "utrakning" && (
          <Choice label="Utrymme" value={config.workSpace} options={[{ value: 15 as const, label: "Litet" }, { value: 30 as const, label: "Mellan" }, { value: 50 as const, label: "Stort" }]} onChange={(workSpace) => set({ workSpace })} />
        )}
        <div className="flex items-center gap-2">
          <Switch id="uf-level" checked={config.showLevel} onCheckedChange={(showLevel) => set({ showLevel })} />
          <Label htmlFor="uf-level">Visa nivå (E, C, A, ★) vid varje uppgift</Label>
        </div>
        <Choice label="Facit" value={config.facit}
          options={[{ value: "svar", label: "Bara svar" }, { value: "losningar", label: "Med lösningsförslag" }, { value: "ingen", label: "Inget facit" }]} onChange={(facit) => set({ facit })} />
      </Section>

      <Section title="Skapa och skriv ut">
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="uf-seed">Bladnummer</Label>
            <Input id="uf-seed" type="number" inputMode="numeric" className="w-32" value={config.seed} onChange={(e) => set({ seed: Math.max(1, Math.round(Number(e.target.value) || 1)) })} />
          </div>
          <Button type="button" variant="secondary" onClick={() => set({ seed: newSeed() })}><Dices className="mr-2 h-4 w-4" />Nya uppgifter</Button>
        </div>
        <p className="text-xs text-muted-foreground">Samma bladnummer och inställningar ger alltid exakt samma uppgifter.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => onPrint("tasks")}><Printer className="mr-2 h-4 w-4" />Skriv ut uppgifter</Button>
          {config.facit !== "ingen" && <Button type="button" variant="outline" onClick={() => onPrint("facit")}>Skriv ut facit</Button>}
          {config.facit !== "ingen" && <Button type="button" variant="outline" onClick={() => onPrint("all")}>Skriv ut allt</Button>}
        </div>
        <p className="text-xs text-muted-foreground">Välj «Spara som PDF» som skrivare för att få en PDF-fil.</p>
      </Section>

      <Section title="Mallar">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = templateName.trim(); if (n) { onSaveTemplate(n); setTemplateName(""); } }}>
          <Input aria-label="Mallens namn" placeholder="Mallens namn" maxLength={80} value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!templateName.trim() || saving}><Save className="mr-2 h-4 w-4" />Spara mall</Button>
        </form>
        {templatesError && <p className="text-sm text-destructive">Mallarna kunde inte hämtas just nu.</p>}
        {!templatesError && templates.length === 0 && <p className="text-xs text-muted-foreground">Spara inställningarna som en mall för att kunna återanvända dem. Mallarna är dina egna.</p>}
        <ul className="space-y-1.5">
          {templates.map((t) => (
            <li key={t.id} className="flex items-center gap-2 rounded-md border border-border/60 px-2 py-1.5">
              <span className="min-w-0 flex-1 truncate text-sm">{t.name}</span>
              <Button type="button" size="sm" variant="outline" onClick={() => onChange({ ...t.config, seed: newSeed() })}>Använd</Button>
              <Button type="button" size="icon" variant="ghost" aria-label={`Ta bort mallen ${t.name}`} onClick={() => onDeleteTemplate(t)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
};
export default ControlPanel;
