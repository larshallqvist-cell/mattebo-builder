import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseConfig, type WorksheetConfig } from "@/lib/uppgiftsfabriken";
import type { Json } from "@/integrations/supabase/types";

const KEY = ["worksheet-templates"] as const;
export interface WorksheetTemplate { id: string; name: string; config: WorksheetConfig }

/** The signed-in teacher's own saved worksheet settings. Access rules admit approved teachers only. */
export const useWorksheetTemplates = (userId: string | undefined, enabled: boolean) => {
  const client = useQueryClient();
  const done = () => client.invalidateQueries({ queryKey: KEY });
  const list = useQuery({
    queryKey: [...KEY, userId],
    enabled: enabled && Boolean(userId),
    queryFn: async (): Promise<WorksheetTemplate[]> => {
      const { data, error } = await supabase.from("worksheet_templates").select("id, name, config").order("name").order("id");
      if (error) throw error;
      return (data ?? []).map((row) => ({ id: row.id, name: row.name, config: parseConfig(row.config) }));
    },
  });
  const save = useMutation({
    mutationFn: async ({ name, config }: { name: string; config: WorksheetConfig }) => {
      if (!userId) throw new Error("Inte inloggad");
      const { error } = await supabase.from("worksheet_templates")
        .upsert({ owner_id: userId, name, config: config as unknown as Json, updated_at: new Date().toISOString() }, { onConflict: "owner_id,name" });
      if (error) throw error;
    },
    onSuccess: done,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("worksheet_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
  });
  return { list, save, remove };
};
