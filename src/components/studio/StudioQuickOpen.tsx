import { Link } from "react-router-dom";
import { Presentation } from "lucide-react";
import { useStudioPresentations } from "@/hooks/useStudio";
import { studioPath } from "@/components/studio/StudioLibrary";
import { LESSON_LABEL, STUDIO_LESSONS } from "@/lib/studio";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Teacher shortcut beside the "Åk" headline: opens lesson 1 or 3 for the highlighted sub-chapter in a new tab. */
const StudioQuickOpen = ({ grade, chapter, section, sectionName }: { grade: number; chapter: number; section: number | null; sectionName?: string }) => {
  const { data: all = [] } = useStudioPresentations();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Mattebo Studio för Åk ${grade}`}
          title="Mattebo Studio"
          className="rounded p-0.5 text-muted-foreground/40 transition-colors hover:text-foreground"
        >
          <Presentation className="h-3 w-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 space-y-2 font-manrope text-sm tracking-normal">
        <p className="font-semibold text-foreground">Mattebo Studio</p>
        {section == null ? (
          <p className="text-muted-foreground">Markera ett delkapitel för att öppna dess genomgång direkt.</p>
        ) : (
          <>
            <p className="text-muted-foreground">{sectionName ?? `${chapter}.${section}`}</p>
            {STUDIO_LESSONS.map((lesson) => {
              const exists = all.some((p) => p.grade === grade && p.chapter === chapter && p.section === section && p.lesson === lesson);
              return exists ? (
                <Link
                  key={lesson}
                  to={studioPath(grade, chapter, section, lesson)}
                  target="_blank"
                  rel="noopener"
                  className="block rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground hover:opacity-90"
                >
                  {LESSON_LABEL[lesson]}
                </Link>
              ) : (
                <p key={lesson} className="rounded-md border border-dashed border-border px-3 py-2 text-muted-foreground">
                  {LESSON_LABEL[lesson]} – saknas
                </p>
              );
            })}
          </>
        )}
        <Link to={studioPath(grade, chapter)} target="_blank" rel="noopener" className="block pt-1 text-primary underline-offset-2 hover:underline">
          Öppna biblioteket
        </Link>
      </PopoverContent>
    </Popover>
  );
};

export default StudioQuickOpen;
