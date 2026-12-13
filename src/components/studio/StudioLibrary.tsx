import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Download, FileDown, Play, Presentation, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useChapterSections } from "@/hooks/useChapterSections";
import { useStudioDelete, useStudioImport, useStudioPresentations, type StoredPresentation } from "@/hooks/useStudio";
import { sectionNumber } from "@/lib/presentations";
import { deliverFile } from "@/lib/download";
import { MAX_CHAPTER, MIN_CHAPTER } from "@/config/app";
import {
  LESSON_LABEL, MAX_IMPORT_BYTES, STUDIO_LESSONS, buildStandaloneHtml, buildStudioExport, describePresentation, exportFileName,
  parseStudioImport, presentationKey, splitConflicts, type StudioLesson, type StudioPresentation,
} from "@/lib/studio";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const GRADES = [6, 7, 8, 9];

export const studioPath = (grade: number, chapter: number, section?: number, lesson?: StudioLesson) =>
  `/studio?grade=${grade}&chapter=${chapter}` + (section && lesson ? `&section=${section}&lesson=${lesson}` : "");

type Preview = { fileName: string; presentations: StudioPresentation[] } | { fileName: string; errors: string[] };

/** The Ocean Deep library: every sub-chapter with its two lessons, plus import and export. */
const StudioLibrary = ({ grade, chapter, onSelect }: { grade: number; chapter: number; onSelect: (grade: number, chapter: number) => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { sections } = useChapterSections(grade, chapter);
  const { data: all = [], isLoading, isError } = useStudioPresentations();
  const importer = useStudioImport(user?.id);
  const remover = useStudioDelete();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [replace, setReplace] = useState(false);
  const [toDelete, setToDelete] = useState<StoredPresentation | null>(null);

  const byKey = useMemo(() => new Map(all.map((p) => [presentationKey(p), p])), [all]);
  const chapters = useMemo(() => {
    const list = Array.from({ length: MAX_CHAPTER - MIN_CHAPTER + 1 }, (_, i) => MIN_CHAPTER + i);
    all.filter((p) => p.grade === grade && !list.includes(p.chapter)).forEach((p) => list.includes(p.chapter) || list.push(p.chapter));
    return list.sort((a, b) => a - b);
  }, [all, grade]);

  // Sub-chapters from the class pages, by the book's own number, plus any stored lesson outside that list.
  const rows = useMemo(() => {
    const list = sections.map((name, i) => ({ section: sectionNumber(name, i, chapter), name }));
    const known = new Set(list.map((r) => r.section));
    all.filter((p) => p.grade === grade && p.chapter === chapter && !known.has(p.section)).forEach((p) => {
      if (!known.has(p.section)) {
        known.add(p.section);
        list.push({ section: p.section, name: `${chapter}.${p.section} ${p.title}` });
      }
    });
    return list.sort((a, b) => a.section - b.section);
  }, [sections, all, grade, chapter]);

  const readFile = async (file: File) => {
    if (file.size > MAX_IMPORT_BYTES) return setPreview({ fileName: file.name, errors: ["Filen är för stor (max 1 MB)."] });
    const result = parseStudioImport(await file.text());
    setReplace(false);
    setPreview("errors" in result ? { fileName: file.name, errors: result.errors } : { fileName: file.name, presentations: result.presentations });
  };

  const split = preview && "presentations" in preview ? splitConflicts(preview.presentations, new Set(byKey.keys())) : null;
  const toImport = split ? (replace ? [...split.fresh, ...split.conflicts] : split.fresh) : [];

  const runImport = () => {
    if (!toImport.length) return;
    importer.mutate(toImport, {
      onSuccess: () => {
        toast({ title: `${toImport.length} ${toImport.length === 1 ? "lektion" : "lektioner"} importerade` });
        setPreview(null);
      },
      onError: () => toast({ title: "Importen misslyckades", description: "Inget ändrades i biblioteket.", variant: "destructive" }),
    });
  };

  const exportLibrary = () => {
    const json = JSON.stringify(buildStudioExport(all), null, 2);
    void deliverFile(new Blob([json], { type: "application/json" }), `mattebo-studio-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const exportHtml = (p: StudioPresentation) =>
    void deliverFile(new Blob([buildStandaloneHtml(p)], { type: "text/html;charset=utf-8" }), exportFileName(p));

  const confirmDelete = () => {
    if (!toDelete) return;
    remover.mutate(toDelete.id, {
      onSuccess: () => toast({ title: `${describePresentation(toDelete)} är borttagen` }),
      onError: () => toast({ title: "Kunde inte ta bort lektionen", variant: "destructive" }),
      onSettled: () => setToDelete(null),
    });
  };

  return (
    <div className="h-screen w-full overflow-y-auto overscroll-contain bg-background p-4 pt-8 sm:p-6 sm:pt-10" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="mx-auto max-w-5xl space-y-5 pb-24">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/admin" aria-label="Till lärarsidan">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <Presentation className="h-6 w-6 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-accent">Mattebo Studio</p>
            <h1 className="font-orbitron text-2xl font-bold text-foreground">Genomgångar</h1>
          </div>
          <Button variant="outline" className="gap-2" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Importera
          </Button>
          <Button variant="outline" className="gap-2" onClick={exportLibrary} disabled={all.length === 0}>
            <Download className="h-4 w-4" /> Exportera allt
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            data-testid="studio-import-file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void readFile(file);
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Årskurs">
          {GRADES.map((g) => (
            <Button key={g} variant={g === grade ? "default" : "outline"} aria-pressed={g === grade} onClick={() => onSelect(g, chapter)}>
              Åk {g}
            </Button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Kapitel">
            {chapters.map((c) => (
              <Button key={c} size="sm" variant={c === chapter ? "secondary" : "ghost"} aria-pressed={c === chapter} onClick={() => onSelect(grade, c)}>
                Kapitel {c}
              </Button>
            ))}
          </div>
        </div>

        {isError && <p role="alert" className="text-sm text-destructive">Biblioteket kunde inte hämtas. Ladda om sidan och försök igen.</p>}
        {isLoading && <p className="text-sm text-muted-foreground">Hämtar genomgångar…</p>}
        {!isLoading && rows.length === 0 && (
          <Card className="p-5 text-sm text-muted-foreground">Kapitel {chapter} har inga delkapitel för Åk {grade} än. Lägg till dem på årskurssidan.</Card>
        )}

        <ul className="space-y-3" aria-label={`Delkapitel i kapitel ${chapter}`}>
          {rows.map(({ section, name }) => (
            <li key={section}>
              <Card className="p-4">
                <h2 className="mb-3 font-nunito text-lg font-semibold text-foreground">{name}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {STUDIO_LESSONS.map((lesson) => {
                    const p = byKey.get(presentationKey({ grade, chapter, section, lesson }));
                    return (
                      <div
                        key={lesson}
                        data-testid={`studio-lesson-${chapter}-${section}-${lesson}`}
                        className={cn("flex items-center gap-2 rounded-lg border p-3", p ? "border-border bg-accent/10" : "border-dashed border-border/70")}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground">{LESSON_LABEL[lesson]}</p>
                          <p className="text-sm text-muted-foreground">{p ? `${p.slides.length} bilder` : "Material saknas"}</p>
                        </div>
                        {p ? (
                          <>
                            <Button asChild className="gap-1.5">
                              <Link to={studioPath(grade, chapter, section, lesson)} aria-label={`Öppna ${LESSON_LABEL[lesson]} för ${name}`}>
                                <Play className="h-4 w-4" /> Öppna
                              </Link>
                            </Button>
                            <Button size="icon" variant="ghost" title="Ladda ner som fristående HTML-fil" aria-label={`Ladda ner ${LESSON_LABEL[lesson]} för ${name} som HTML`} onClick={() => exportHtml(p)}>
                              <FileDown className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-destructive" title="Ta bort lektionen" aria-label={`Ta bort ${LESSON_LABEL[lesson]} för ${name}`} onClick={() => setToDelete(p)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button disabled variant="outline">Saknas</Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          Lektion 2 repeterar vid behov lektion 1, och lektion 4 återanvänder lektion 3. I genomgången: mellanslag eller högerpil för nästa bild, L ledtråd, S lösningssteg, F facit, B tom tavla.
        </p>
      </div>

      <Dialog open={preview != null} onOpenChange={(o) => !o && !importer.isPending && setPreview(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto font-manrope">
          <DialogHeader>
            <DialogTitle>Importera genomgångar</DialogTitle>
            <DialogDescription>{preview?.fileName}</DialogDescription>
          </DialogHeader>
          {preview && "errors" in preview && (
            <div role="alert" className="space-y-2">
              <p className="text-sm font-semibold text-destructive">Filen kan inte importeras. Inget har ändrats.</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
                {preview.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}
          {split && (
            <div className="space-y-3">
              <ul className="divide-y divide-border/60 rounded-lg border border-border/60" aria-label="Lektioner i filen">
                {[...split.fresh.map((p) => ({ p, conflict: false })), ...split.conflicts.map((p) => ({ p, conflict: true }))].map(({ p, conflict }) => (
                  <li key={presentationKey(p)} className="flex items-center gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-semibold">{describePresentation(p)}</span>
                      <span className="block truncate text-muted-foreground">{p.title} · {p.slides.length} bilder</span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", conflict ? "bg-amber-400/20 text-amber-300" : "bg-primary/20 text-primary")}>
                      {conflict ? "Finns redan" : "Ny"}
                    </span>
                  </li>
                ))}
              </ul>
              {split.conflicts.length > 0 && (
                <label className="flex items-start gap-2 rounded-lg border border-amber-400/40 p-3 text-sm">
                  <Checkbox checked={replace} onCheckedChange={(v) => setReplace(v === true)} className="mt-0.5" />
                  <span>
                    Ersätt {split.conflicts.length === 1 ? "den lektion" : `de ${split.conflicts.length} lektioner`} som redan finns. Utan kryss lämnas de orörda.
                  </span>
                </label>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPreview(null)} disabled={importer.isPending}>{split ? "Avbryt" : "Stäng"}</Button>
            {split && (
              <Button onClick={runImport} disabled={toImport.length === 0 || importer.isPending}>
                {toImport.length === 0 ? "Inget nytt att importera" : `Importera ${toImport.length} ${toImport.length === 1 ? "lektion" : "lektioner"}`}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete != null} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ta bort lektionen?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && `${describePresentation(toDelete)} – ${toDelete.title} tas bort ur biblioteket. Exportera först om du vill ha kvar en kopia.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Ta bort</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default StudioLibrary;
