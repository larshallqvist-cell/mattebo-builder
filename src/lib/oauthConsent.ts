import { supabase } from "@/integrations/supabase/client";
export type ConsentDetails = {
  client?: { name?: string; client_name?: string; client_id?: string };
  redirect_uri?: string; scope?: string; scopes?: string[]; redirect_url?: string; redirect_to?: string;
};
type Result<T> = { data: T | null; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<Result<ConsentDetails>>;
  approveAuthorization: (id: string) => Promise<Result<{ redirect_url?: string; redirect_to?: string }>>;
  denyAuthorization: (id: string) => Promise<Result<{ redirect_url?: string; redirect_to?: string }>>;
};
/** Local types for the managed SDK's beta namespace; never call raw auth endpoints. */
export const oauthApi = (): OAuthApi => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;
