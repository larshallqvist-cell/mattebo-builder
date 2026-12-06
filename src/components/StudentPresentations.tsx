import { useEffect, useState } from "react";
import { BookOpen, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePresentationAccess } from "@/hooks/usePresentationAccess";
import { useToast } from "@/hooks/use-toast";
import { sectionNumber } from "@/lib/presentations";
import { showHtmlInWindow } from "@/components/ClassPresentationLink";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Deck = { chapter: number; section: number; file_path: string; file_name: string };
type Chapter = { chapter: number; sections: string[] };
type ClassDeck = { url: string; file_path: string | null; file_name: string | null };

export default function StudentPresentations({ grade }: { grade: number }) {
  const { user, isTeacher, accessStatus } = useAuth();
  const access = usePresentationAccess(isTeacher ? undefined : user?.id);
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [classDeck, setClassDeck] = useState<ClassDeck | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const allowed = !isTeacher && accessStatus === "approved" && access.enabled && access.grade === grade;

  useEffect(() => {
    if (!open || !allowed) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    void Promise.all([
      supabase.from("section_presentations").select("chapter,section,file_path,file_name").eq("grade", grade).order("chapter").order("section"),
      supabase.from("chapter_sections").select("chapter,sections").eq("grade", grade).order("chapter"),
      supabase.from("class_presentations").select("url,file_path,file_name").eq("grade", grade).maybeSingle(),
    ]).then(([files, names, fallback]) => {
      if (cancelled) return;
      setError(Boolean(files.error || names.error || fallback.error));
      setDecks(files.data ?? []);
      setChapters(names.data ?? []);
      setClassDeck(fallback.data ?? null);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [open, allowed, grade]);

  const show = async (path: string | null, name: string, url?: string) => {
    // Open synchronously for iPad popup blockers; permission is checked again
    // before either downloading a private file or opening a Slides link.
    const win = window.open("", "_blank");
    if (!win) return toast({ title: "Tillåt popup-fönster för Mattebo", variant: "destructive" });
    win.document.title = "Laddar genomgång…";
    const permission = await supabase.rpc("can_read_presentations", { p_grade: grade });
    if (permission.error || permission.data !== true) {
      win.close();
      access.refresh();
      setOpen(false);
      return toast({ title: "Du har inte längre tillgång till genomgångarna", variant: "destructive" });
    }
    if (!path) {
      if (url?.startsWith("https://docs.google.com/presentation/")) {
        win.opener = null;
        win.location.href = url;
      } else win.close();
      return;
    }
    const { data, error: fileError } = await supabase.storage.from("class-presentations").download(path);
    if (fileError || !data) {
      win.close();
      return toast({ title: "Kunde inte öppna genomgången", variant: "destructive" });
    }
    showHtmlInWindow(win, await data.text(), name);
  };

  if (!allowed) return null;

  const chapterNumbers = [...new Set(decks.map((deck) => deck.chapter))];
  return (
    <div className="order-last w-full pt-2">
      <Button variant="outline" size="sm" className="gap-2" onClick={() => setOpen(true)}><BookOpen className="h-4 w-4" />Genomgångar</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto font-manrope">
          <DialogHeader>
            <DialogTitle>Genomgångar · Åk {grade}</DialogTitle>
            <DialogDescription>Exempel och genomgångar från din lärare.</DialogDescription>
          </DialogHeader>
          {loading ? <p className="text-sm text-muted-foreground">Laddar genomgångar…</p> : error ? (
            <p role="alert" className="text-sm text-destructive">Kunde inte hämta genomgångarna. Stäng och försök igen.</p>
          ) : (
            <div className="space-y-5">
              {chapterNumbers.map((chapter) => (
                <section key={chapter} className="space-y-2">
                  <h3 className="text-sm font-semibold">Kapitel {chapter}</h3>
                  <ul className="divide-y divide-border">
                    {decks.filter((deck) => deck.chapter === chapter).map((deck) => {
                      const names = chapters.find((item) => item.chapter === chapter)?.sections ?? [];
                      const label = names.find((name, index) => sectionNumber(name, index, chapter) === deck.section) ?? `${chapter}.${deck.section}`;
                      return <li key={deck.section}><Button variant="ghost" className="h-auto min-h-11 w-full justify-between gap-3 whitespace-normal px-2 py-3 text-left" onClick={() => void show(deck.file_path, label)}><span className="min-w-0 break-words">{label}</span><Play className="h-4 w-4 shrink-0" /></Button></li>;
                    })}
                  </ul>
                </section>
              ))}
              {(classDeck?.file_path || classDeck?.url) && <Button variant="outline" className="gap-2" onClick={() => void show(classDeck.file_path, `Genomgång · Åk ${grade}`, classDeck.url)}><Play className="h-4 w-4" />Klassens genomgång</Button>}
              {!decks.length && !classDeck?.file_path && !classDeck?.url && <p className="text-sm text-muted-foreground">Inga genomgångar uppladdade ännu.</p>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}