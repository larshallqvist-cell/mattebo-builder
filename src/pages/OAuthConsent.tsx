import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { oauthApi } from "@/lib/oauthConsent";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const location = useLocation();
  const id = params.get("authorization_id") ?? "";
  const { user, loading, accessStatus, isTeacher, signInWithGoogle, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const allowed = isTeacher && accessStatus === "approved";
  const details = useQuery({
    queryKey: ["oauth-consent", id, user?.id], enabled: !!id && !!user && !loading && allowed,
    retry: false, staleTime: 0, refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await oauthApi().getAuthorizationDetails(id);
      if (error || !data) throw new Error("Anslutningsförfrågan är ogiltig eller har gått ut. Börja om i ChatGPT.");
      const immediate = data.redirect_url ?? data.redirect_to;
      if (immediate && !data.client) window.location.assign(immediate);
      return data;
    },
  });
  const decide = async (approve: boolean) => {
    if (busy || !allowed || !id || !details.data) return;
    setBusy(true); setActionError("");
    try {
      const { data, error } = approve ? await oauthApi().approveAuthorization(id) : await oauthApi().denyAuthorization(id);
      if (error) throw new Error("Beslutet kunde inte skickas. Försök igen.");
      const target = data?.redirect_url ?? data?.redirect_to;
      if (!target) throw new Error("Ingen återgång till klienten kunde hämtas. Börja om i ChatGPT.");
      window.location.assign(target);
    } catch (error) { setActionError(error instanceof Error ? error.message : "Anslutningen misslyckades."); setBusy(false); }
  };
  const client = details.data?.client?.name ?? details.data?.client?.client_name ?? "den externa klienten";
  const scopes = details.data?.scopes ?? details.data?.scope?.split(" ").filter(Boolean) ?? [];
  return <main className="min-h-screen flex items-center justify-center p-6">
    <section className="w-full max-w-xl rounded-3xl border border-border bg-card p-7 shadow-xl space-y-5" aria-labelledby="consent-title">
      <ShieldCheck className="h-9 w-9 text-primary" aria-hidden="true" />
      <h1 id="consent-title" className="font-display text-2xl font-semibold">Anslut {details.data ? client : "ChatGPT"} till Mattebo</h1>
      {loading || accessStatus === "loading" ? <p role="status">Kontrollerar inloggning…</p>
        : !id ? <p role="alert">Anslutningsförfrågan saknas. Börja anslutningen från ChatGPT.</p>
        : !user ? <>
          <p className="text-muted-foreground">Logga in med ditt lärarkonto för att granska och godkänna anslutningen.</p>
          <Button onClick={() => void signInWithGoogle(location.pathname + location.search + location.hash)} className="h-11 gap-[10px] px-3 bg-white text-[#1F1F1F] border border-[#747775] hover:bg-[#F2F2F2] text-sm font-medium">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Fortsätt med Google
          </Button>
        </> : !allowed ? <><p role="alert">Den här kopplingen är bara tillgänglig för godkända lärare. Elever kan inte ansluta.</p><Button variant="outline" onClick={() => void signOut()}>Byt konto</Button></>
        : details.isPending ? <p role="status">Hämtar anslutningsförfrågan…</p>
        : details.isError ? <p role="alert">{details.error.message}</p>
        : details.data ? <>
          <p className="text-sm text-muted-foreground">Inloggad som {user.email}</p>
          <p>{client} får läsa elevnamn, årskurs och sparade resultat från de interna spelen med din lärarbehörighet.</p>
          <p className="text-sm text-muted-foreground">Inga elev-e-postadresser, fritextsvar eller läraranteckningar delas. Klienten kan inte ändra resultaten. Mattebos befintliga behörigheter gäller fortfarande.</p>
          {details.data.redirect_uri && <p className="text-xs text-muted-foreground break-all">Klientens returadress: {details.data.redirect_uri}</p>}
          {!!scopes.length && <ul className="text-sm text-muted-foreground list-disc pl-5">{scopes.map((scope) => <li key={scope}>{scope === "openid" || scope === "profile" ? "Din grundläggande kontoprofil" : scope === "email" ? "Din egen e-postadress för inloggning (inte elevernas)" : `Ytterligare begärd behörighet: ${scope}`}</li>)}</ul>}
          {actionError && <p role="alert" className="text-destructive">{actionError}</p>}
          <div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={() => void decide(true)}>Godkänn anslutning</Button><Button disabled={busy} variant="outline" onClick={() => void decide(false)}>Avböj anslutning</Button><Button disabled={busy} variant="ghost" onClick={() => void signOut()}>Byt konto</Button></div>
        </> : null}
    </section>
  </main>;
}
