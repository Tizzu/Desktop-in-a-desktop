export interface Remaining { past: boolean; days: number; hours: number; minutes: number }

/** Tempo che manca a `target` (o trascorso, se passato), scomposto in giorni, ore e minuti. */
export function remaining(target: number, now: number): Remaining {
  const diff = Math.abs(target - now);
  return {
    past: target < now,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
  };
}

/** Se e come una scadenza si ripete. */
export type Repeat = 'none' | 'weekly' | 'monthly' | 'yearly';
export const REPEATS: Repeat[] = ['none', 'weekly', 'monthly', 'yearly'];

/** La data della scadenza `k` periodi dopo `base` (il giorno del mese si accorcia se serve: il 31 diventa il 28 a febbraio). */
function shifted(base: Date, repeat: Exclude<Repeat, 'none'>, k: number): Date {
  const h = base.getHours(), mi = base.getMinutes();
  if (repeat === 'weekly') return new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7 * k, h, mi);
  const total = base.getMonth() + (repeat === 'yearly' ? 12 * k : k);
  const y = base.getFullYear() + Math.floor(total / 12), m = total % 12;
  const lastDay = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(base.getDate(), lastDay), h, mi);
}

/** La prossima volta (ms) in cui cade la scadenza: se è già passata e si ripete, la prima occorrenza che non è passata. */
export function nextOccurrence(at: number, repeat: Repeat, now: number): number {
  if (repeat === 'none' || Number.isNaN(at) || at >= now) return at;
  const base = new Date(at);
  for (let k = 1; k < 20_000; k++) {
    const t = shifted(base, repeat, k).getTime();
    if (t >= now) return t;
  }
  return at;
}
