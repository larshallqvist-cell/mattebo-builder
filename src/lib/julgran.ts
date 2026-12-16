/**
 * Julgranens tid på året. Granen är en säsongsknapp: den står fram i
 * december och trettondedag jul ut, annars syns den inte alls.
 * Datumen ändras här, ingen annanstans.
 */
export const julgranSynlig = (date: Date): boolean => {
  const month = date.getMonth(); // 0 = januari, 11 = december
  const day = date.getDate();
  if (month === 11) return true;
  if (month === 0) return day <= 13;
  return false;
};
