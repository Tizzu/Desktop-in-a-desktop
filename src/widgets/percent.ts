/** Percentuali, sconti e mance: conti di tutti i giorni, senza passare dalla calcolatrice. */
export const round2 = (n: number) => Math.round(n * 100) / 100;

/** "X% di Y". */
export const percentOf = (pct: number, of: number) => round2((pct / 100) * of);

/** "A è quanto per cento di B"; null se B è zero. */
export const ratio = (part: number, whole: number): number | null => (whole === 0 ? null : round2((part / whole) * 100));

/** Prezzo scontato: quanto si risparmia e quanto si paga. */
export function discount(price: number, pct: number) {
  const saved = round2((price * pct) / 100);
  return { saved, final: round2(price - saved) };
}

/** Conto con la mancia, diviso tra `people` persone (almeno una). */
export function tip(bill: number, pct: number, people: number) {
  const n = Math.max(1, Math.floor(people) || 1);
  const tipAmount = round2((bill * pct) / 100);
  const total = round2(bill + tipAmount);
  return { tip: tipAmount, total, perPerson: round2(total / n) };
}

/** Numero scritto in un campo (accetta la virgola); NaN se non lo è. */
export const num = (s: string): number => (s.trim() === '' ? NaN : Number(s.trim().replace(',', '.')));
