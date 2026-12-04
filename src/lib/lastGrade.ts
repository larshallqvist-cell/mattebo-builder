/** Remembers the last grade page visited so game "back" links return there instead of the start page. */
const KEY = "mattebo:lastGradePage";

export function rememberGradePage(grade: number) {
  try { localStorage.setItem(KEY, `/ak${grade}`); } catch { /* ignore */ }
}

export function backHomePath(): string {
  try {
    const v = localStorage.getItem(KEY);
    if (v && /^\/ak[6-9]$/.test(v)) return v;
  } catch { /* ignore */ }
  return "/";
}
