/** Larghezza di un pulsante della barra del Taccuino e spazio tra due pulsanti (px): devono coincidere con lo stile. */
export const BTN = 28;
export const GAP = 2;

/**
 * Quanti pulsanti (su `total`) stanno in `room` px su una riga sola. Se non entrano tutti, uno dei posti va al pulsante
 * «altro» che apre i rimanenti. Mai meno di zero né più di `total`.
 */
export function fitCount(room: number, total: number): number {
  const row = (n: number) => (n <= 0 ? 0 : n * BTN + (n - 1) * GAP);
  if (row(total) <= room) return total;
  let n = total - 1;
  while (n > 0 && row(n) + GAP + BTN > room) n--;
  return n;
}
