/** Canonical local paths only; never decode twice or allow an external redirect. */
export function oauthReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  try {
    const origin = "https://app.invalid";
    const target = new URL(value, origin);
    if (target.origin !== origin || target.pathname.startsWith("//")) return "/";
    return target.pathname + target.search + target.hash;
  } catch { return "/"; }
}
/** Existing drill return, plus the exact OAuth consent page. */
export function loginReturnPath(value: unknown): string {
  const path = oauthReturnPath(value);
  const pathname = path.split(/[?#]/)[0];
  return pathname === "/.lovable/oauth/consent" || path === "/braklabbet" ? path : "/";
}
