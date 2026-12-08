import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { requireApprovedUser } from "../_shared/auth.ts";
import { PACKS } from "../_shared/femSnabbaBank.ts";
import { gradePack, publicPack } from "../_shared/femSnabba.ts";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "Använd POST." }, 405);
  const auth = await requireApprovedUser(req, cors);
  if (auth.error || !auth.userId) return auth.error ?? reply({ error: "Logga in först." }, 401);
  if (Number(req.headers.get("content-length") ?? 0) > 20000) return reply({ error: "För långt svar." }, 400);
  const db = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });
  try {
    const text = await req.text();
    if (text.length > 20000) return reply({ error: "För långt svar." }, 400);
    const body = JSON.parse(text);
    const { data: roles, error: roleError } = await db.from("user_roles").select("role").eq("user_id", auth.userId).eq("role", "admin");
    if (roleError) throw new Error("Kunde inte kontrollera behörigheten.");
    const teacher = Boolean(roles?.length);
    const teacherActions = ["catalog", "preview", "open", "close", "feedback"];
    if (teacherActions.includes(body.action) && !teacher) return reply({ error: "Endast lärare har tillgång." }, 403);
    if (body.action === "catalog") return reply({ packs: PACKS.map(publicPack) });
    if (body.action === "preview" || body.action === "open") {
      const pack = PACKS.find((p) => p.key === body.pack_key);
      if (!pack) return reply({ error: "Frågepaketet finns inte." }, 404);
      if (body.action === "preview") return reply({ pack });
      const { data, error } = await db.rpc("open_fem_snabba", { p_teacher: auth.userId, p_grade: pack.grade, p_pack: pack.key, p_title: pack.title, p_questions: pack.questions });
      if (error) throw new Error(error.message);
      return reply({ round: data });
    }
    if (body.action === "close") {
      const { data, error } = await db.from("fem_snabba_rounds").update({ is_open: false }).eq("id", body.round_id).select("id").single();
      if (error) throw new Error("Kunde inte stänga omgången.");
      return reply({ id: data.id });
    }
    if (body.action === "feedback") {
      if (typeof body.note !== "string" || body.note.length > 2000) return reply({ error: "Kommentaren får vara högst 2 000 tecken." }, 400);
      const { data, error } = await db.from("fem_snabba_responses").update({ teacher_note: body.note.trim(), reviewed_at: new Date().toISOString() }).eq("id", body.response_id).select("id").single();
      if (error) throw new Error("Kunde inte spara kommentaren.");
      return reply({ id: data.id });
    }
    if (body.action === "submit" || body.action === "solutions") {
      const { data: round, error } = await db.from("fem_snabba_rounds").select("id,grade,pack_key,is_open").eq("id", body.round_id).single();
      if (error || !round) return reply({ error: "Omgången finns inte." }, 404);
      const { data: profile } = await db.from("profiles").select("class_grade").eq("id", auth.userId).single();
      if (!teacher && profile?.class_grade !== round.grade) return reply({ error: "Omgången tillhör en annan årskurs." }, 403);
      const pack = PACKS.find((p) => p.key === round.pack_key);
      if (!pack) throw new Error("Frågepaketet saknas.");
      if (body.action === "solutions") {
        if (!teacher) {
          const { data: own } = await db.from("fem_snabba_responses").select("id").eq("round_id", round.id).eq("user_id", auth.userId).maybeSingle();
          if (round.is_open || !own) return reply({ error: "Facit visas när läraren stängt omgången och du har lämnat in." }, 403);
        }
        return reply({ marking: pack.marking });
      }
      if (teacher) return reply({ error: "Förhandsgranska utan att lämna in elevresultat." }, 403);
      const result = gradePack(pack, body.answers);
      const { data, error: saveError } = await db.rpc("submit_fem_snabba", { p_user: auth.userId, p_round: round.id, p_answers: result.answers, p_correct: result.correct });
      if (saveError) throw new Error(saveError.message);
      return reply({ response: data });
    }
    return reply({ error: "Okänd åtgärd." }, 400);
  } catch (err) {
    return reply({ error: err instanceof Error ? err.message : "Något gick fel. Försök igen." }, 400);
  }
});