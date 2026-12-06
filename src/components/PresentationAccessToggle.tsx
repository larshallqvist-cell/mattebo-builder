import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { usePresentationAccess } from "@/hooks/usePresentationAccess";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { isClassGrade } from "@/lib/studentClasses";

export default function PresentationAccessToggle({ userId, grade }: { userId: string; grade: number | null }) {
  const { isAdmin } = useAuth();
  const { enabled, loading, error, refresh } = usePresentationAccess(userId);
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  if (!isAdmin) return null;
  const validGrade = isClassGrade(grade);

  const save = async (next: boolean) => {
    setSaving(true);
    const { error: saveError } = await supabase.from("presentation_access").upsert({ user_id: userId, enabled: next, updated_at: new Date().toISOString() });
    setSaving(false);
    if (saveError) {
      toast({ title: "Kunde inte ändra tillgången", variant: "destructive" });
      return;
    }
    refresh();
    toast({ title: next ? "Eleven har nu tillgång till sina genomgångar" : "Tillgången till genomgångar är avstängd" });
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
      <div>
        <label htmlFor={`presentations-${userId}`} className="text-sm font-semibold">Tillgång till genomgångar</label>
        <p className="text-xs text-muted-foreground">{error ? "Kunde inte hämta tillgången." : validGrade ? `Alla genomgångar i Åk ${grade}` : "Välj elevens årskurs först."}</p>
      </div>
      <Switch id={`presentations-${userId}`} checked={enabled} disabled={loading || saving || error || !validGrade} onCheckedChange={(next) => void save(next)} aria-label="Tillgång till genomgångar" />
    </div>
  );
}