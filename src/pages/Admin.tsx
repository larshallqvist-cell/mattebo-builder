import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Check, X, ArrowLeft, Shield, Trash2, Pencil, ClipboardList,
  CalendarDays, Inbox, Users, Mail, RefreshCw, IdCard, BarChart3, Gamepad2, Zap, Presentation, Download, FileText, FlaskConical,
} from "lucide-react";
import SelfAssessmentGoals from "@/components/SelfAssessmentGoals";
import { Link, Navigate } from "react-router-dom";
import { forceAppUpdate } from "@/pwa";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import LessonPlanEditor from "@/components/LessonPlanEditor";
import AnnouncementEditor from "@/components/AnnouncementEditor";
import HomeworkEditor from "@/components/HomeworkEditor";
import SurveyAdmin from "@/components/SurveyAdmin";
import SelfAssessmentAdmin from "@/components/SelfAssessmentAdmin";
import CollapsibleAdminSection from "@/components/CollapsibleAdminSection";
import BraklabbetResults from "@/components/BraklabbetResults";
import TabelltestResults from "@/components/TabelltestResults";
import AlgebraResults from "@/components/AlgebraResults";
import ProcentResults, { KOORDINAT_MODES, LINJE_MODES } from "@/components/ProcentResults";
import BrakResults from "@/components/BrakResults";
import EkvationResults from "@/components/EkvationResults";
import StudentActivityResults from "@/components/StudentActivityResults";
import StudentClassRoster from "@/components/StudentClassRoster";
import Elevkort from "@/components/Elevkort";
import ExamSheetsEditor from "@/components/ExamSheetsEditor";
import GameVisibilityMatrix from "@/components/GameVisibilityMatrix";
import FemSnabbaTeacher from "@/components/FemSnabbaTeacher";
import ResultExport from "@/components/ResultExport";

interface AccessRequest {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  status: string;
  created_at: string;
  reviewed_at: string | null;
}

const Admin = () => {
  const { user, isAdmin, accessStatus, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchRequests = async () => {
    const { data, error } = await supabase
      .from("access_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) setRequests(data as AccessRequest[]);
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) fetchRequests();
  }, [isAdmin]);

  const updateStatus = async (id: string, status: "approved" | "denied") => {
    const { error } = await supabase
      .from("access_requests")
      .update({
        status,
        reviewed_at: new Date().toISOString(),
        reviewed_by: user?.id,
      })
      .eq("id", id);

    if (error) {
      toast({ title: "Fel", description: error.message, variant: "destructive" });
    } else {
      toast({ title: status === "approved" ? "Godkänd!" : "Nekad" });
      fetchRequests();
    }
  };

  const deleteUser = async (r: AccessRequest) => {
    setDeletingId(r.id);
    const { data, error } = await supabase.functions.invoke("delete-user", {
      body: { user_id: r.user_id },
    });
    setDeletingId(null);

    const message = (data as any)?.error ?? error?.message;
    if (message) {
      toast({ title: "Kunde inte radera", description: message, variant: "destructive" });
    } else {
      toast({ title: "Användare raderad", description: r.email });
      fetchRequests();
    }
  };

  const DeleteButton = ({ r }: { r: AccessRequest }) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={deletingId === r.id} className="gap-1">
          <Trash2 className="w-4 h-4" /> Radera
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Radera användare permanent?</AlertDialogTitle>
          <AlertDialogDescription>
            {r.email} tas bort helt — inloggning, profil och behörighet försvinner.
            Detta går inte att ångra.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Avbryt</AlertDialogCancel>
          <AlertDialogAction onClick={() => deleteUser(r)}>Radera</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  if (authLoading || accessStatus === "loading" || accessStatus === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Laddar…</p>
      </div>
    );
  }

  if (!user || accessStatus !== "approved" || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const pending = requests.filter((r) => r.status === "pending");
  const handled = requests.filter((r) => r.status !== "pending");

  const pendingBadge = pending.length > 0 && (
    <span className="relative flex items-center gap-2 shrink-0">
      <span className="relative flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
      </span>
      <span className="text-sm font-semibold text-amber-500">{pending.length} nya</span>
    </span>
  );

  return (
    <div
      className="h-screen w-full overflow-y-auto overscroll-contain bg-background p-6 pt-24"
      style={{ WebkitOverflowScrolling: "touch" }}
    >
      <div className="max-w-5xl mx-auto space-y-4 pb-24">
        <div className="flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-orbitron font-bold text-foreground">
              Admin
            </h1>
          </div>
          {/* Mailbox lamp: lit when new access requests have arrived */}
          <div className="ml-auto flex items-center gap-2" title={pending.length > 0 ? `${pending.length} väntande förfrågningar` : "Inga väntande förfrågningar"}>
            {pending.length > 0 && (
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
              </span>
            )}
            <Mail className={`w-5 h-5 ${pending.length > 0 ? "text-amber-400" : "text-muted-foreground"}`} />
            {pending.length > 0 && (
              <span className="text-sm font-semibold text-amber-500">{pending.length}</span>
            )}
          </div>
          {/* Escape-knapp: låser upp fastnad PWA-cache på en knapptryckning */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => forceAppUpdate()}
            title="Tvinga uppdatering – rensar cache och service worker"
            className="shrink-0"
          >
            <RefreshCw className="w-5 h-5" />
          </Button>
        </div>

        <h2 className="pt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Planera och meddela</h2>
        <div className="grid grid-flow-dense grid-cols-1 gap-3 md:grid-cols-2">
        <CollapsibleAdminSection title="Lektionsplanering" icon={<CalendarDays className="w-5 h-5" />}>
          <LessonPlanEditor />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Läxruta" icon={<Pencil className="w-5 h-5" />}>
          <HomeworkEditor />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Anslag" icon={<Mail className="w-5 h-5" />}>
          <AnnouncementEditor />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Veckoavstämning" icon={<ClipboardList className="w-5 h-5" />}>
          <SurveyAdmin />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Självskattning per delkapitel" icon={<ClipboardList className="w-5 h-5" />}>
          <SelfAssessmentAdmin />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Spel per klass och kapitel" icon={<Gamepad2 className="w-5 h-5" />}>
          <GameVisibilityMatrix />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Fem snabba" icon={<Zap className="w-5 h-5" />}>
          <FemSnabbaTeacher />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Uppgiftsfabriken" icon={<FileText className="w-5 h-5" />}>
          <div className="space-y-3 p-4">
            <p className="text-sm text-muted-foreground">
              Skapa arbetsblad för utskrift: välj årskurs, områden och svårighetsfördelning, så får du nya uppgifter med facit varje gång.
            </p>
            <Button asChild>
              <Link to="/uppgiftsfabriken">Öppna Uppgiftsfabriken</Link>
            </Button>
          </div>
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Mattebo Studio" icon={<Presentation className="w-5 h-5" />}>
          <div className="space-y-3 p-4">
            <p className="text-sm text-muted-foreground">
              Genomgångar för projektorn: Lektion 1 (introduktion) och Lektion 3 (repetition och fördjupning) per delkapitel, med ledtråd, lösningssteg och facit som du tar fram själv.
            </p>
            <div className="flex flex-wrap gap-2">
              {[6, 7, 8, 9].map((g) => (
                <Button key={g} asChild variant="outline">
                  <Link to={`/studio?grade=${g}&chapter=1`}>Åk {g}</Link>
                </Button>
              ))}
            </div>
          </div>
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Matematiklaboratoriet" icon={<FlaskConical className="w-5 h-5" />}>
          <div className="space-y-3 p-4">
            <p className="text-sm text-muted-foreground">
              Det hemliga talet: skapa ett rum, visa rumskoden på tavlan och led klassen varv för varv. Ett inloggat konto per lag. Rummet gäller i sex timmar och raderas när du avslutar.
            </p>
            <Button asChild>
              <Link to="/labbet/hemliga-talet">Öppna Det hemliga talet</Link>
            </Button>
          </div>
        </CollapsibleAdminSection>
        </div>

        <h2 className="pt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Elever</h2>
        <div className="grid grid-flow-dense grid-cols-1 gap-3 md:grid-cols-2">
        <CollapsibleAdminSection title="Elever och klasser" icon={<Users className="w-5 h-5" />}>
          <StudentClassRoster />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Elevkort" icon={<IdCard className="w-5 h-5" />}>
          <Elevkort />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Exportera elevresultat för analys" icon={<Download className="w-5 h-5" />}>
          <ResultExport />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="ChatGPT – spelresultat" icon={<Shield className="w-5 h-5" />}>
          <div className="p-5 space-y-3 text-sm">
            <p className="font-semibold">Skrivskyddad koppling för godkända lärare</p>
            <p className="text-muted-foreground">När kopplingen ansluts får ChatGPT läsa elevnamn, årskurs och sparade resultat från de interna spelen. Du loggar in med ditt Mattebo-konto och godkänner klienten.</p>
            <p className="text-muted-foreground">Inga elev-e-postadresser, fritextsvar, läraranteckningar eller provresultat från kalkylblad ingår. Resultaten kan inte ändras. Sänka skepp sparar inga resultat.</p>
            <p className="text-muted-foreground">Den här sidan aktiverar inte anslutningen i ChatGPT. Nya versioner av kopplingen kräver publicering av Mattebo.</p>
          </div>
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Provresultat (kalkylblad)" icon={<ClipboardList className="w-5 h-5" />}>
          <ExamSheetsEditor />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Elevaktivitet" icon={<Users className="w-5 h-5" />}>
          <StudentActivityResults />
        </CollapsibleAdminSection>
        </div>

        <h2 className="pt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Resultat i övningarna</h2>
        <div className="grid grid-flow-dense grid-cols-1 gap-3 md:grid-cols-2">
        <CollapsibleAdminSection title="Måluppfyllelse – självskattning" icon={<BarChart3 className="w-5 h-5" />}>
          <SelfAssessmentGoals />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Ekvationspusslet – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <EkvationResults />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Algebra – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <AlgebraResults />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Procent – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <ProcentResults />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Koordinater – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <ProcentResults table="koordinat_attempts" modes={KOORDINAT_MODES} />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Räta linjen – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <ProcentResults table="linje_attempts" modes={LINJE_MODES} />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Bråkträning – elevstatistik" icon={<ClipboardList className="w-5 h-5" />}>
          <BrakResults />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Tabelltestet – resultat" icon={<ClipboardList className="w-5 h-5" />}>
          <TabelltestResults />
        </CollapsibleAdminSection>
        <CollapsibleAdminSection title="Bråklabbet – elevresultat" icon={<ClipboardList className="w-5 h-5" />}>
          <BraklabbetResults />
        </CollapsibleAdminSection>
        </div>

        <h2 className="pt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Inloggning och behörighet</h2>
        <div className="grid grid-flow-dense grid-cols-1 gap-3 md:grid-cols-2">
        <CollapsibleAdminSection
          title={`Väntande förfrågningar (${pending.length})`}
          icon={<Inbox className="w-5 h-5" />}
          badge={pendingBadge}
        >
          <div className="p-5">
            {loading ? (
              <p className="text-muted-foreground text-sm">Laddar…</p>
            ) : pending.length === 0 ? (
              <p className="text-muted-foreground text-sm">Inga väntande förfrågningar.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Namn</TableHead>
                    <TableHead>E-post</TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead className="text-right">Åtgärd</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.full_name || "—"}</TableCell>
                      <TableCell>{r.email}</TableCell>
                      <TableCell>
                        {new Date(r.created_at).toLocaleDateString("sv-SE")}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          onClick={() => updateStatus(r.id, "approved")}
                          className="gap-1"
                        >
                          <Check className="w-4 h-4" /> Godkänn
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => updateStatus(r.id, "denied")}
                          className="gap-1"
                        >
                          <X className="w-4 h-4" /> Neka
                        </Button>
                        <DeleteButton r={r} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CollapsibleAdminSection>
        <CollapsibleAdminSection
          title={`Insläppta och hanterade (${handled.length})`}
          icon={<Users className="w-5 h-5" />}
        >
          <div className="p-5">
            {handled.length === 0 ? (
              <p className="text-muted-foreground text-sm">Inga hanterade ännu.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Namn</TableHead>
                    <TableHead>E-post</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Datum</TableHead>
                    <TableHead className="text-right">Åtgärd</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {handled.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.full_name || "—"}</TableCell>
                      <TableCell>{r.email}</TableCell>
                      <TableCell>
                        <span
                          className={
                            r.status === "approved"
                              ? "text-green-500"
                              : "text-destructive"
                          }
                        >
                          {r.status === "approved" ? "Godkänd" : "Nekad"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {new Date(r.created_at).toLocaleDateString("sv-SE")}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {r.status === "approved" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateStatus(r.id, "denied")}
                            className="gap-1"
                          >
                            <X className="w-4 h-4" /> Neka
                          </Button>
                        )}
                        <DeleteButton r={r} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CollapsibleAdminSection>
        </div>















      </div>
    </div>
  );
};

export default Admin;
