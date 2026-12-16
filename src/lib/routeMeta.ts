/** Title and description per route, so every page describes itself in browser tabs, search results and shared links. */
export const SITE_URL = "https://mattebo.com";
export type RouteMeta = { title: string; description: string };
const page = (name: string, description: string): RouteMeta => ({ title: `${name} – Mattebo`, description });
const grade = (g: number) => page(`Årskurs ${g}`, `Matematik för årskurs ${g} på Leteboskolan: lektionsplanering, resurser till varje kapitel samt övningar och spel.`);

export const HOME_META: RouteMeta = { title: "Mattebo – Leteboskolans mattesida för årskurs 6–9", description: "Mattebo är Leteboskolans mattesida med lektionsplaneringar, resurser och övningar i matematik för årskurs 6–9." };
const ROUTES: Record<string, RouteMeta> = {
  "/": HOME_META,
  "/ak6": grade(6), "/ak7": grade(7), "/ak8": grade(8), "/ak9": grade(9),
  "/admin": page("Lärarpanelen", "Lärarens verktyg i Mattebo: planering, elevresultat och inställningar för klasserna."),
  "/studio": page("Mattebo Studio", "Lärarens genomgångar i matematik, ordnade efter årskurs, kapitel och delkapitel."),
  "/uppgiftsfabriken": page("Uppgiftsfabriken", "Lärarens verktyg för att skapa arbetsblad med facit i bråk, procent, algebra och taluppfattning."),
  "/braklabbet": page("Bråkträning", "Träna bråk steg för steg: bråkform och blandad form, förlängning, gemensam nämnare och de fyra räknesätten."),
  "/tabelltestet": page("Tabelltestet", "Testa multiplikationstabellerna på tid, med röst eller tangentbord."),
  "/algebra": page("Algebra", "Öva på att förenkla uttryck och beräkna deras värde, nivå för nivå."),
  "/procent": page("Procent", "Träna procenträkning med procenttriangeln och förändringsfaktor i sex steg."),
  "/ekvationer": page("Ekvationspusslet", "Lös bildpussel som tränar ekvationer och prioriteringsregler."),
  "/koordinater": page("Koordinater", "Läs av och sätt ut punkter i koordinatsystemet, även med negativa tal och halva steg."),
  "/sankaskepp": page("Sänka skepp", "Spela sänka skepp i koordinatsystemet mot Kapten Koordinat eller en kompis."),
  "/kistan": page("Kistan", "Lös ekvationer genom att göra kistan ensam på ena sidan av likhetstecknet."),
  "/geometrigymmet": page("Geometrigymmet", "Träna prefix och enhetsomvandlingar för längd, massa, rymd och volym."),
  "/mangdtraning": page("Mängdträning", "Mängdträna bråk, decimalform, förändringsfaktor och procentenheter."),
  "/femsnabba": page("Fem snabba", "Fem korta frågor om dagens delkapitel i matematik."),
  "/uppgifter": page("Uppgiftsfabriken – träna", "Träna bråk, procent, algebra och taluppfattning med nya uppgifter varje gång."),
  "/sannolikhet": page("Sannolikhetslabbet", "Träna sannolikhet med lyckohjul, kulor, kortlek, mynt och träddiagram."),
  "/linjen": page("Räta linjen", "Träna räta linjens ekvation: avläs m och k, skriv ekvationen och rita linjen."),
  "/labbet/hemliga-talet": page("Det hemliga talet", "Matematiklaboratoriet: en gemensam klassaktivitet där lagen räknar varv för varv och jämför sina tal på tavlan."),
  "/.lovable/oauth/consent": page("Anslut till Mattebo", "Godkänn eller avböj en extern koppling till ditt lärarkonto i Mattebo."),
};
export const NOT_FOUND_META = page("Sidan finns inte", "Sidan du letade efter finns inte på Mattebo.");

const clean = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname) || "/";
export const routeMeta = (pathname: string): RouteMeta => ROUTES[clean(pathname)] ?? NOT_FOUND_META;
/** A page's own address (never the start page), without query or hash. */
export const canonicalUrl = (pathname: string) => `${SITE_URL}${clean(pathname)}`;
export const ROUTE_META_PATHS = Object.keys(ROUTES);
