import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Display state only; the database independently checks every read and write. */
export function usePresentationAccess(userId: string | undefined) {
  const [state, setState] = useState({ userId: "", enabled: false, grade: null as number | null, loading: true, error: false });
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setState({ userId, enabled: false, grade: null, loading: true, error: false });
    void Promise.all([
      supabase.from("presentation_access").select("enabled").eq("user_id", userId).maybeSingle(),
      supabase.from("profiles").select("class_grade").eq("id", userId).maybeSingle(),
    ]).then(([access, profile]) => {
      if (cancelled) return;
      setState({ userId, enabled: access.data?.enabled === true, grade: profile.data?.class_grade ?? null, loading: false, error: Boolean(access.error || profile.error) });
    });
    return () => { cancelled = true; };
  }, [userId, revision]);

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return { ...state, enabled: state.userId === userId && state.enabled && !state.error, loading: state.userId !== userId || state.loading, refresh };
}