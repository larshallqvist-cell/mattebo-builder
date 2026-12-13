const n = (label: string, extra: any = {}, children: any[] = []) => ({ label, ...extra, children });
const hat = (c: string, l: string, ch: any[] = []) => n(l, { icon: "hat", color: c }, ch);
const shirt = (c: string, l: string, ch: any[] = [], b = false) => n(l, { icon: "shirt", color: c, ...(b ? { blocked: true } : {}) }, ch);
const pants = (c: string, l: string, b = false) => n(l, { icon: "pants", color: c, ...(b ? { blocked: true } : {}) });
const scarves = () => [["green", "Grön"], ["yellow", "Gul"], ["purple", "Lila"]].map(([c, l]) => n(l, { icon: "scarf", color: c }));
const ic = (icon: string, color: string) => ({ type: "icon", icon, color });

export const l1 = (slides: any[]) => {
  slides[0].tree = { show: "solution", levels: ["Mössa", "Halsduk"], nodes: [hat("red", "Röd", scarves()), hat("blue", "Blå", scarves())] };
  slides[2].tree = { show: "solution", levels: ["Kast 1", "Kast 2"], nodes: ["Krona", "Klave"].map((a) => n(a, {}, ["Krona", "Klave"].map((b) => n(b)))) };
  const free = () => [pants("green", "Gröna"), pants("black", "Svarta")];
  const limited = () => [pants("green", "Gröna", true), pants("black", "Svarta")];
  slides.push({
    label: "Träd med undantag",
    question: ["Mössa ", ic("hat", "green"), ic("hat", "red"), "  Tröja ", ic("shirt", "green"), ic("shirt", "blue"), ic("shirt", "yellow"), "  Byxor ", ic("pants", "green"), ic("pants", "black"),
      "  Med grön mössa får inget annat vara grönt. Hur många klädval?"],
    hint: "Utan regeln finns 2 · 3 · 2 = 12 klädval. Vilka grenar ska strykas?",
    tree: { show: "solution", levels: ["Mössa", "Tröja", "Byxor"], nodes: [
      hat("green", "Grön", [shirt("green", "Grön", [], true), shirt("blue", "Blå", limited()), shirt("yellow", "Gul", limited())]),
      hat("red", "Röd", [shirt("green", "Grön", free()), shirt("blue", "Blå", free()), shirt("yellow", "Gul", free())]),
    ] },
    steps: ["Röd mössa: 3 · 2 = 6 klädval.", "Grön mössa: 2 tröjor · 1 byxa = 2 klädval.", "6 + 2 = 8"],
    answer: "8 klädval",
  });
  return slides;
};
export const l3 = (slides: any[]) => {
  slides[2].tree = { show: "solution", levels: ["Tiotal", "Ental"], nodes: ["1", "2", "3"].map((a) => n(a, {}, ["1", "2", "3"].map((b) => n(b, b === a ? { blocked: true } : {})))) };
  return slides;
};
