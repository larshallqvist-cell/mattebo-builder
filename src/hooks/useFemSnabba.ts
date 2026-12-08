import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Round, Submission } from "@/lib/femSnabba";

export async function femAction<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("fem-snabba", { body });
  if (error) {
    let message = "Kunde inte kontakta Fem snabba. Försök igen.";
    if (error.context instanceof Response) {
      try { const details = await error.context.json(); if (typeof details.error === "string") message = details.error; } catch { /* retain useful fallback */ }
    }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export function useFemSnabba(grade: number | null) {
  const { user, isAdmin, accessStatus } = useAuth();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [responses, setResponses] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!grade || !user || accessStatus !== "approved") { setRounds([]); setResponses([]); setLoading(false); return; }
    const { data, error: fetchError } = await supabase.from("fem_snabba_rounds").select("*").eq("grade", grade).order("created_at", { ascending: false }).limit(30);
    if (fetchError) { setError("Kunde inte hämta omgångarna."); setLoading(false); return; }
    const list = (data ?? []) as unknown as Round[];
    let result: Submission[] = [];
    if (list.length) {
      let query = supabase.from("fem_snabba_responses").select("*").in("round_id", list.map((r) => r.id)).order("created_at", { ascending: false });
      if (!isAdmin) query = query.eq("user_id", user.id);
      const saved = await query;
      if (saved.error) { setError("Kunde inte hämta elevsvaren."); setLoading(false); return; }
      result = (saved.data ?? []) as unknown as Submission[];
    }
    setRounds(list); setResponses(result); setError(""); setLoading(false);
  }, [grade, user?.id, isAdmin, accessStatus]);

  useEffect(() => {
    setRounds([]); setResponses([]); setLoading(true);
    void load();
    const focus = () => { if (!document.hidden) void load(); };
    window.addEventListener("focus", focus); document.addEventListener("visibilitychange", focus);
    return () => { window.removeEventListener("focus", focus); document.removeEventListener("visibilitychange", focus); };
  }, [load]);

  const activeId = rounds.find((r) => r.is_open)?.id;
  useEffect(() => {
    if (!grade || !user || accessStatus !== "approved") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => void load(), 150); };
    const channel = supabase.channel(`femsnabba-${grade}-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "fem_snabba_rounds", filter: `grade=eq.${grade}` }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "fem_snabba_rounds", filter: `grade=eq.${grade}` }, refresh);
    if (isAdmin && activeId) {
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "fem_snabba_responses", filter: `round_id=eq.${activeId}` }, refresh);
    } else if (!isAdmin) {
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "fem_snabba_responses", filter: `user_id=eq.${user.id}` }, refresh)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "fem_snabba_responses", filter: `user_id=eq.${user.id}` }, refresh);
    }
    let subscribed = false;
    channel.subscribe((status) => { if (status === "SUBSCRIBED") { if (subscribed) refresh(); subscribed = true; } });
    return () => { clearTimeout(timer); void supabase.removeChannel(channel); };
  }, [grade, user?.id, isAdmin, activeId, accessStatus, load]);
  return { rounds, responses, loading, error, reload: load };
}