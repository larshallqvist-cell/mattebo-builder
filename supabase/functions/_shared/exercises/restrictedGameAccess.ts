/** Shared with the server: only these three selected games enforce the matrix here. */
export type RestrictedGame = "kistan" | "geometrigymmet" | "sannolikhet";
export type GameAccessRow = { grade: number; chapter: number; game_key: string; enabled: boolean };

export function restrictedDefault(game: RestrictedGame, grade: number): boolean {
  return game === "kistan" ? grade === 6 || grade === 7 : game === "geometrigymmet" ? grade === 7 : true;
}

export function restrictedGameAvailable(game: RestrictedGame, grade: number | null | undefined, isAdmin = false, rows: readonly GameAccessRow[] = []): boolean {
  if (isAdmin) return true;
  // Preserve the existing policy for unassigned users and non-student accounts.
  if (grade === null || grade === undefined || grade < 6 || grade > 9) return true;
  return [1, 2, 3, 4, 5].some((chapter) => {
    const override = rows.find((row) => row.grade === grade && row.chapter === chapter && row.game_key === game);
    return override ? override.enabled : restrictedDefault(game, grade);
  });
}