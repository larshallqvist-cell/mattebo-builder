import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { STUDIO_VERSION, parseDeck, type StudioLesson, type StudioPresentation } from "@/lib/studio";
import type { Json } from "@/integrations/supabase/types";

export const STUDIO_QUERY_KEY = ["studio-presentations"] as const;

export interface StoredPresentation extends StudioPresentation {
  id: string;
  updatedAt: string;
}

/** Every stored walkthrough. Access rules admit approved teachers only; others get an empty list. */
export const useStudioPresentations = (enabled = true) =>
  useQuery({
    queryKey: STUDIO_QUERY_KEY,
    enabled,
    queryFn: async (): Promise<StoredPresentation[]> => {
      const { data, error } = await supabase
        .from("studio_presentations")
        .select("id, grade, chapter, section, lesson_number, title, deck_data, updated_at")
        .order("grade")
        .order("chapter")
        .order("section")
        .order("lesson_number");
      if (error) throw error;
      return (data ?? []).flatMap((row) => {
        const deck = parseDeck(row.deck_data);
        if (!deck) return [];
        return [{
          id: row.id,
          grade: row.grade,
          chapter: row.chapter,
          section: row.section,
          lesson: row.lesson_number as StudioLesson,
          title: row.title,
          slides: deck.slides,
          updatedAt: row.updated_at,
        }];
      });
    },
  });

/** Saves a validated import in one statement, so either every lesson is written or none. */
export const useStudioImport = (userId: string | undefined) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (presentations: StudioPresentation[]) => {
      const now = new Date().toISOString();
      const rows = presentations.map((p) => ({
        grade: p.grade,
        chapter: p.chapter,
        section: p.section,
        lesson_number: p.lesson,
        title: p.title,
        deck_data: { version: STUDIO_VERSION, slides: p.slides } as unknown as Json,
        created_by: userId ?? null,
        updated_at: now,
      }));
      const { error } = await supabase.from("studio_presentations").upsert(rows, { onConflict: "grade,chapter,section,lesson_number" });
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: STUDIO_QUERY_KEY }),
  });
};

export const useStudioDelete = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("studio_presentations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: STUDIO_QUERY_KEY }),
  });
};
