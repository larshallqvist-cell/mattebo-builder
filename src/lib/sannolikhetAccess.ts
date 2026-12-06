import type { VisibilityRow } from "./gameVisibility";
import { restrictedGameAvailable } from "./restrictedGameAccess";

/** Samma regel som Kistan: spelmatrisen styr elever; lärare, vårdnadshavare och elever utan klass släpps in. */
export function sannolikhetAvailable(grade: number | null | undefined, isAdmin = false, rows: readonly VisibilityRow[] = []): boolean {
  return restrictedGameAvailable("sannolikhet", grade, isAdmin, rows);
}
