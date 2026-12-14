import { useState } from "react";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { deliverFile } from "@/lib/download";
import { GAME_KEYS, GAME_RESULTS, type GameKey } from "@/lib/gameResults";
import { EXPORT_GRADES, buildExportSheets, exportFileName, pseudonymize, rangeBounds, type Sheet } from "@/lib/resultExport";
import { loadExportRounds, loadExportRows, loadExportStudents } from "@/lib/resultExportData";

type Ready = { blob: Blob; name: string; students: number; without: number; results: number; tasks: number };
const field = "h-10 rounded-md border border-input bg-background px-3 text-sm";

async function toXlsx(sheets: Sheet[]): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  return writeXlsxFile(sheets.map((s) => ({
    sheet: s.name, stickyRowsCount: 1, columns: s.widths.map((width) => ({ width })),
    data: [s.headers.map((value) => ({ value, fontWeight: "bold" as const })), ...s.rows.map((row) => row.map((value) => (value === null || value === "" ? null : value)))],
  }))).toBlob();
}

/** Teacher-only, read-only export of all saved game results to one Excel file. */
export default function ResultExport() {
  const { isAdmin } = useAuth();
  const [grade, setGrade] = useState("all");
  const [period, setPeriod] = useState<"all" | "range">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [names, setNames] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState<Ready | null>(null);
  if (!isAdmin) return null;

  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setReady(null); setError(""); };

  async function prepare() {
    setReady(null); setError("");
    const useRange = period === "range";
    if (useRange && !from && !to) return setError("Välj minst ett datum, eller välj hela historiken.");
    const bounds = rangeBounds(useRange ? from || null : null, useRange ? to || null : null);
    if (typeof bounds === "string") return setError(bounds);
    const gradeNumber = grade === "all" ? null : Number(grade);
    try {
      setBusy("Hämtar elever …");
      const students = await loadExportStudents(gradeNumber);
      const ids = gradeNumber ? students.map((s) => s.id) : null;
      const rows: Partial<Record<GameKey, Record<string, unknown>[]>> = {};
      for (const game of GAME_KEYS) {
        setBusy(`Hämtar ${GAME_RESULTS[game].title} …`);
        rows[game] = await loadExportRows(game, bounds, ids);
      }
      setBusy("Skapar Excel-filen …");
      const createdAt = new Date().toISOString();
      const sheets = buildExportSheets({ students, pseudonyms: await pseudonymize(students.map((s) => s.id)), rows, rounds: await loadExportRounds(), grade: gradeNumber,
        from: useRange ? from || null : null, to: useRange ? to || null : null, createdAt, includeNames: names });
      const sheet = (name: string) => sheets.find((s) => s.name === name)!;
      setReady({ blob: await toXlsx(sheets), name: exportFileName(gradeNumber, createdAt), students: students.length, without: Number(sheet("Om exporten").rows[4][1]), results: sheet("Resultat").rows.length, tasks: sheet("Uppgifter").rows.length });
    } catch {
      setError("Det gick inte att hämta alla resultat, så ingen fil skapades. Försök igen.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-4 p-5 text-sm" data-testid="result-export">
      <p className="text-muted-foreground">Skapar en Excel-fil med alla sparade spelresultat, med flikarna Elever, Spel, Resultat, Kunskapsområden och Uppgifter. Elever utan resultat finns med. Inga e-postadresser eller inloggningsuppgifter ingår, och ingenting ändras i Mattebo.</p>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 font-medium">Årskurs
          <select className={field} value={grade} disabled={!!busy} onChange={(e) => change(setGrade)(e.target.value)}>
            <option value="all">Alla årskurser</option>
            {EXPORT_GRADES.map((g) => <option key={g} value={g}>Åk {g}</option>)}
          </select>
        </label>
        <label className="grid gap-1 font-medium">Period
          <select className={field} value={period} disabled={!!busy} onChange={(e) => change(setPeriod)(e.target.value as "all" | "range")}>
            <option value="all">Hela historiken</option>
            <option value="range">Datumintervall</option>
          </select>
        </label>
        {period === "range" && <>
          <label className="grid gap-1 font-medium">Från och med
            <input type="date" className={field} value={from} max={to || undefined} disabled={!!busy} onChange={(e) => change(setFrom)(e.target.value)} />
          </label>
          <label className="grid gap-1 font-medium">Till och med
            <input type="date" className={field} value={to} min={from || undefined} disabled={!!busy} onChange={(e) => change(setTo)(e.target.value)} />
          </label>
        </>}
      </div>
      <label className="flex min-h-10 items-center gap-2">
        <input type="checkbox" className="h-4 w-4" checked={names} disabled={!!busy} onChange={(e) => change(setNames)(e.target.checked)} />
        Ta med elevernas namn (avmarkera för en fil med bara pseudonyma elev-ID)
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={prepare} disabled={!!busy} variant={ready ? "outline" : "default"}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileSpreadsheet className="mr-2 h-4 w-4" />}
          {ready ? "Skapa om filen" : "Skapa Excel-fil"}
        </Button>
        {ready && <Button onClick={() => void deliverFile(ready.blob, ready.name)}><Download className="mr-2 h-4 w-4" />Ladda ner Excel-fil</Button>}
        <span role="status" className="text-muted-foreground">{busy}</span>
      </div>
      {error && <p role="alert" className="font-medium text-destructive">{error}</p>}
      {ready && <p data-testid="result-export-summary">Filen är klar: {ready.students} elever (varav {ready.without} utan resultat), {ready.results} resultatrader och {ready.tasks} enskilda svar.</p>}
    </div>
  );
}
