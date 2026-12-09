import { useEffect, useMemo, useState } from "react";
import { Eye, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { femAction, useFemSnabba } from "@/hooks/useFemSnabba";
import type { Marking, Pack, PublicPack, Question, Submission } from "@/lib/femSnabba";

const GRADES = [6, 7, 8, 9];
const MARK_LABEL = ["A", "B", "C", "D"];
const fmt = (value: string | null) =>
  value ? new Date(value).toLocaleString("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const answerText = (answer: string | string[] | undefined) => (Array.isArray(answer) ? answer.join(" · ") : answer ?? "—");

/** One question exactly as the student sees it, plus the teacher's facit and explanation. */
function PackView({ questions, marking }: { questions: Question[]; marking?: Marking[] }) {
  return (
    <ol className="space-y-4">
      {questions.map((q, i) => (
        <li key={q.id} className="space-y-1.5 rounded-2xl border border-border bg-card/40 p-3">
          <p className="text-sm font-semibold text-foreground">{i + 1}. {q.prompt}</p>
          {q.kind === "choice" && q.options && (
            <p className="text-xs text-muted-foreground">{q.options.map((o, k) => `${MARK_LABEL[k]} ${o}`).join("  ·  ")}</p>
          )}
          {q.kind === "match" && q.left && (
            <p className="text-xs text-muted-foreground">
              {q.left.map((l, k) => `${String.fromCharCode(65 + k)} ${l} → ${Array.isArray(marking?.[i]?.answer) ? marking?.[i]?.answer[k] : "?"}`).join("  ·  ")}
            </p>
          )}
          {q.kind === "short" && <p className="text-xs text-muted-foreground">Svar: {marking?.[i]?.answer ?? "?"}{q.unit ? ` ${q.unit}` : ""}</p>}
          {q.kind === "explain" && <p className="text-xs text-muted-foreground">Eleven förklarar med egna ord. Läraren läser.</p>}
          {marking?.[i]?.explanation && <p className="text-xs text-muted-foreground">Facit: {marking[i].explanation}</p>}
        </li>
      ))}
    </ol>
  );
}

/** Admin: preview a ready pack, open it for the class, close it and read the answers. */
const FemSnabbaTeacher = ({ initialGrade = 6 }: { initialGrade?: number }) => {
  const { toast } = useToast();
  const [grade, setGrade] = useState(initialGrade);
  const [packs, setPacks] = useState<PublicPack[]>([]);
  const [packsError, setPacksError] = useState("");
  const [preview, setPreview] = useState<PublicPack | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [facit, setFacit] = useState<Record<string, Marking[]>>({});
  const { rounds, responses, loading, error, reload } = useFemSnabba(grade);

  useEffect(() => {
    setPacks([]); setPreview(null); setPacksError("");
    femAction<{ packs: PublicPack[] }>({ action: "catalog" })
      .then((r) => setPacks(r.packs.filter((p) => p.grade === grade)))
      .catch((e: unknown) => setPacksError(e instanceof Error ? e.message : "Kunde inte hämta frågepaketen."));
  }, [grade]);

  useEffect(() => {
    const ids = [...new Set(responses.map((r) => r.user_id))].filter((id) => !names[id]);
    if (!ids.length) return;
    void supabase.from("profiles").select("id,full_name").in("id", ids).then(({ data }) => {
      setNames((prev) => {
        const next = { ...prev };
        for (const row of (data ?? []) as { id: string; full_name: string | null }[]) next[row.id] = row.full_name ?? "Okänd elev";
        return next;
      });
    });
  }, [responses, names]);

  const active = rounds.find((r) => r.is_open) ?? null;
  const lastClosed = useMemo(() => rounds.filter((r) => !r.is_open).slice(0, 3), [rounds]);
  // Omgången som läraren tittar på: den öppna, annars den senast stängda så att svaren går att läsa och kommentera efteråt.
  const focus = active ?? lastClosed[0] ?? null;
  const ownResponses = useMemo(() => (focus ? responses.filter((r) => r.round_id === focus.id) : []), [responses, focus]);

  const openPack = async (pack: PublicPack) => {
    try {
      await femAction<{ round: { id: string } }>({ action: "open", pack_key: pack.key });
      setPreview(null);
      toast({ title: "Omgången är öppen", description: `${pack.title} · Åk ${pack.grade}. Nu ser eleverna den.` });
      await reload();
    } catch (e: unknown) {
      toast({ title: "Kunde inte starta omgången", description: e instanceof Error ? e.message : "Något gick fel.", variant: "destructive" });
    }
  };

  const closeRound = async (roundId: string) => {
    try {
      await femAction<{ id: string }>({ action: "close", round_id: roundId });
      toast({ title: "Omgången är stängd", description: "Facit visas för elever som har lämnat in." });
      await reload();
    } catch (e: unknown) {
      toast({ title: "Kunde inte stänga omgången", description: e instanceof Error ? e.message : "Något gick fel.", variant: "destructive" });
    }
  };

  const saveNote = async (response: Submission, note: string) => {
    try {
      await femAction<{ id: string }>({ action: "feedback", response_id: response.id, note });
      toast({ title: "Kommentaren är sparad" });
      await reload();
    } catch (e: unknown) {
      toast({ title: "Kunde inte spara kommentaren", description: e instanceof Error ? e.message : "Något gick fel.", variant: "destructive" });
    }
  };

  /** Facit for one round, fetched from the server so the answers never travel with the round row. */
  const showFacit = async (packKey: string) => {
    if (facit[packKey]) {
      setFacit((prev) => { const next = { ...prev }; delete next[packKey]; return next; });
      return;
    }
    try {
      const { pack } = await femAction<{ pack: Pack }>({ action: "preview", pack_key: packKey });
      setFacit((prev) => ({ ...prev, [packKey]: pack.marking }));
    } catch (e: unknown) {
      toast({ title: "Kunde inte hämta facit", description: e instanceof Error ? e.message : "Något gick fel.", variant: "destructive" });
    }
  };

  if (loading) return <p className="py-6 text-sm text-muted-foreground">Laddar …</p>;
  if (error) return <p role="alert" className="py-6 text-sm font-semibold text-coral">{error}</p>;

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Fem grundläggande frågor ur kapitel 3. Eleven svarar direkt i appen, de fyra första rättas automatiskt och den sista
        är en förklaring med egna ord som du läser.
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Årskurs">
        {GRADES.map((g) => (
          <Button key={g} size="sm" variant={grade === g ? "default" : "outline"} onClick={() => { setGrade(g); setPreview(null); }}>
            Åk {g}
          </Button>
        ))}
      </div>

      {packsError && <p role="alert" className="text-sm font-semibold text-coral">{packsError}</p>}

      {focus && (
        <section className="space-y-3 rounded-2xl border border-primary/40 bg-primary/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-foreground">{focus.title} · Åk {focus.grade}{active ? "" : " · stängd"}</p>
              <p className="text-xs text-muted-foreground">Öppnad {fmt(focus.created_at)} · {ownResponses.length} inlämnade</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => void showFacit(focus.pack_key)}>
                {facit[focus.pack_key] ? "Dölj facit" : "Visa facit"}
              </Button>
              {active && (
                <Button size="sm" onClick={() => void closeRound(active.id)}>
                  <X className="mr-1 h-4 w-4" /> Stäng omgången
                </Button>
              )}
            </div>
          </div>

          {facit[focus.pack_key] && <PackView questions={focus.questions} marking={facit[focus.pack_key]} />}

          {ownResponses.length === 0 && <p className="text-sm text-muted-foreground">Inga svar har kommit in ännu.</p>}
          <ul className="space-y-3">
            {ownResponses.map((r) => (
              <li key={r.id} className="space-y-2 rounded-xl border border-border bg-card p-3">
                <p className="text-sm font-semibold text-foreground">
                  {names[r.user_id] ?? "Elev"} · {r.score} av {r.total} rätt · {fmt(r.created_at)}
                </p>
                <ol className="space-y-1 text-xs text-muted-foreground">
                  {focus.questions.map((q, i) => (
                    <li key={q.id}>
                      {i + 1}. {answerText(r.answers[i])}
                      {r.correct[i] === true ? " · rätt" : r.correct[i] === false ? " · fel" : " · din förklaring läses"}
                    </li>
                  ))}
                </ol>
                <NoteField response={r} onSave={saveNote} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {preview && (
        <section className="space-y-3 rounded-2xl border border-border bg-card/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-foreground">{preview.title} · förhandsvisning</p>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>Stäng</Button>
              <Button size="sm" onClick={() => void openPack(preview)}>
                <Play className="mr-1 h-4 w-4" /> Starta omgången
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Frågorna är exakt som eleven ser dem. Facit och förklaringar visas bara här, aldrig i elevens vy.
          </p>
          <PackView questions={preview.questions} />
          <Button size="sm" variant="outline" onClick={() => void showFacit(preview.key)}>
            {facit[preview.key] ? "Dölj facit" : "Visa facit"}
          </Button>
          {facit[preview.key] && <PackView questions={preview.questions} marking={facit[preview.key]} />}
        </section>
      )}

      {!active && (
        <section className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Frågepaket kapitel 3 · Åk {grade}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {packs.map((p) => (
              <li key={p.key}>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card/40 px-3 py-2">
                  <span className="min-w-0 truncate text-sm text-foreground">{p.title}</span>
                  <Button size="sm" variant="outline" onClick={() => setPreview(p)}>
                    <Eye className="mr-1 h-4 w-4" /> Förhandsvisa
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lastClosed.filter((r) => r.id !== focus?.id).length > 0 && (
        <section className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Tidigare omgångar</p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {lastClosed.filter((r) => r.id !== focus?.id).map((r) => (
              <li key={r.id}>{r.title} · stängd · {responses.filter((x) => x.round_id === r.id).length} inlämnade</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

/** Teacher comment on one student's explanation. */
function NoteField({ response, onSave }: { response: Submission; onSave: (r: Submission, note: string) => Promise<void> }) {
  const [value, setValue] = useState(response.teacher_note ?? "");
  const [busy, setBusy] = useState(false);
  const dirty = value.trim() !== (response.teacher_note ?? "").trim();
  return (
    <div className="flex items-center gap-2">
      <Input
        aria-label="Kommentar till eleven"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Kommentar till elevens förklaring"
        className="h-9 text-sm"
      />
      <Button
        size="sm"
        variant="outline"
        disabled={!dirty || busy}
        onClick={() => { setBusy(true); void onSave(response, value.trim()).finally(() => setBusy(false)); }}
      >
        Spara
      </Button>
    </div>
  );
}

export default FemSnabbaTeacher;
