import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Answer, Figure, Question } from "@/lib/femSnabba";

/** Schematic, explicitly labelled figures; never require measurements from the screen. */
export function FemFigure({ figure }: { figure: Figure }) {
  const [a, b, c] = figure.labels;
  return <svg viewBox="0 0 300 170" role="img" aria-label={`${figure.kind}: ${figure.labels.join(", ")}`} className="mx-auto my-4 w-full max-w-xs text-primary">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round">
      {figure.kind === "rectangle" && <rect x="65" y="30" width="170" height="90" />}
      {figure.kind === "triangle" && <><path d="M55 125 L245 125 L150 25 Z" /><path d="M150 25 V125" strokeDasharray="5 5" /><path d="M150 113 H162 V125" /></>}
      {figure.kind === "circle" && <><circle cx="150" cy="78" r="55" /><path d="M150 78 H205" /><circle cx="150" cy="78" r="2" /></>}
      {figure.kind === "angle" && <><path d="M35 125 H265 M150 125 L205 25" /><path d="M117 125 Q130 68 170 89" /></>}
      {figure.kind === "box" && <><path d="M75 55 H205 V125 H75 Z M75 55 L105 25 H235 V95 L205 125 M205 55 L235 25" /><path d="M75 125 L105 95 H235 M105 25 V95" strokeDasharray="5 5" /></>}
      {figure.kind === "cylinder" && <><ellipse cx="150" cy="35" rx="65" ry="20" /><path d="M85 35 V120 C85 147 215 147 215 120 V35" /><path d="M150 35 H215" /></>}
      {figure.kind === "pyramid" && <><path d="M150 20 L65 120 L175 145 L245 110 Z M150 20 L175 145" /><path d="M150 20 V120 M65 120 L135 90 L245 110" strokeDasharray="5 5" /></>}
    </g>
    <g fill="currentColor" className="font-nunito text-sm" textAnchor="middle">
      <text x="150" y={figure.kind === "circle" || figure.kind === "cylinder" ? 15 : 163}>{a}</text>
      {b && <text x="figure.kind" y="82" textAnchor="start" transform="translate(240 0)">{b}</text>}
      {c && <text x="100" y="18">{c}</text>}
    </g>
  </svg>;
}

export default function FemSnabbaQuestion({ question: q, answer, onChange, disabled = false }: { question: Question; answer: Answer; onChange: (a: Answer) => void; disabled?: boolean }) {
  const text = typeof answer === "string" ? answer : "";
  const pairs = Array.isArray(answer) ? answer : [];
  return <section className="space-y-5">
    <h2 className="font-orbitron text-xl font-semibold leading-relaxed text-foreground sm:text-2xl">{q.prompt}</h2>
    {q.figure && <FemFigure figure={q.figure} />}
    {q.kind === "choice" && <div role="group" aria-label="Svarsalternativ" className="grid gap-3 sm:grid-cols-2">
      {q.options?.map((value, i) => <Button key={value} variant={text === value ? "default" : "outline"} aria-pressed={text === value} disabled={disabled} onClick={() => onChange(value)} className="h-auto min-h-16 justify-start gap-3 whitespace-normal px-4 py-3 text-left text-base">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-current text-sm">{String.fromCharCode(65 + i)}</span><span className="min-w-0 break-words">{value}</span>
      </Button>)}
    </div>}
    {q.kind === "short" && <div className="flex items-center gap-3">
      <label htmlFor={q.id} className="sr-only">Ditt svar</label>
      <Input id={q.id} aria-label="Ditt svar" disabled={disabled} value={text} onChange={(event) => onChange(event.target.value)} maxLength={2000} autoComplete="off" className="h-14 max-w-xs text-xl" />
      {q.unit && <span className="text-lg font-semibold text-muted-foreground">{q.unit}</span>}
    </div>}
    {q.kind === "match" && <div className="space-y-3">
      {q.left?.map((label, i) => <div key={label} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2">
        <label className="text-base font-semibold text-foreground">{String.fromCharCode(65 + i)}. {label}</label>
        <Select disabled={disabled} value={pairs[i] || ""} onValueChange={(value) => { const next = q.left?.map((_, j) => pairs[j] ?? "") ?? []; next[i] = value; onChange(next); }}>
          <SelectTrigger aria-label={`Para ihop ${label}`} className="h-12"><SelectValue placeholder="Välj motsvarighet" /></SelectTrigger>
          <SelectContent>{q.right?.map((value) => <SelectItem key={value} value={value} disabled={pairs.includes(value) && pairs[i] !== value}>{value}</SelectItem>)}</SelectContent>
        </Select>
      </div>)}
    </div>}
    {q.kind === "explain" && <><label htmlFor={q.id} className="sr-only">Din förklaring</label><Textarea id={q.id} aria-label="Din förklaring" disabled={disabled} value={text} onChange={(event) => onChange(event.target.value)} maxLength={2000} rows={5} className="text-base leading-relaxed" /><p className="text-sm text-muted-foreground">Din lärare läser din förklaring.</p></>}
  </section>;
}