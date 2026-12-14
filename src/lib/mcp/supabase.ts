import { createClient } from "@supabase/supabase-js";
import { ToolError, type ToolContext } from "@lovable.dev/mcp-js";

type Runtime = typeof globalThis & { Deno?: { env?: { get?: (name: string) => string | undefined } }; process?: { env?: Record<string, string | undefined> } };
function runtimeEnv(name: string) {
  const runtime = globalThis as Runtime;
  return runtime.Deno?.env?.get?.(name) ?? runtime.process?.env?.[name];
}
function configuredEnv(names: readonly string[]) {
  for (const name of names) { const value = runtimeEnv(name)?.trim(); if (value) return value; }
}
function projectUrl() {
  const value = configuredEnv(["SUPABASE_URL", "VITE_SUPABASE_URL"]);
  if (!value) throw new Error("Missing app service URL");
  return value;
}
function publishableKey() {
  const direct = configuredEnv(["SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY"]);
  if (direct) return direct;
  const keyset = runtimeEnv("SUPABASE_PUBLISHABLE_KEYS");
  if (keyset) {
    try {
      const parsed: unknown = JSON.parse(keyset);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const keys = parsed as Record<string, unknown>;
        const value = [keys.default, ...Object.values(keys)].find((v): v is string => typeof v === "string" && v.trim().startsWith("sb_publishable_"));
        if (value) return value.trim();
      }
    } catch { /* A malformed dictionary can coexist with a legacy public key. */ }
  }
  const legacy = configuredEnv(["SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY"]);
  if (!legacy) throw new Error("Missing app public key");
  return legacy;
}
export function supabaseForUser(ctx: ToolContext) {
  const token = ctx.getToken();
  if (!ctx.isAuthenticated() || !token || !ctx.getClientId()) throw new ToolError("Logga in via den skyddade kopplingen.");
  return createClient(projectUrl(), publishableKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function assertTeacher(client: { rpc: (name: string) => PromiseLike<{ data: unknown; error: unknown }> }) {
  const { data, error } = await client.rpc("is_approved_teacher");
  if (error || data !== true) throw new ToolError("Kopplingen kräver ett godkänt lärarkonto i Mattebo.");
}
export async function teacherClient(ctx: ToolContext) {
  const client = supabaseForUser(ctx);
  await assertTeacher(client);
  return client;
}
