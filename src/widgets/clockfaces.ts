/** Stili del widget Orologio e la logica che non dipende dal disegno: lancette, colonne binarie, impostazioni. */
export type ClockStyle = 'digital' | 'analog' | 'both' | 'binary';
export type HourFormat = 'auto' | '24' | '12';

export const CLOCK_STYLES: ClockStyle[] = ['digital', 'analog', 'both', 'binary'];
export const HOUR_FORMATS: HourFormat[] = ['auto', '24', '12'];

export interface ClockOpts { style: ClockStyle; seconds: boolean; date: boolean; format: HourFormat }

/** Le impostazioni salvate nello stato, con i valori di prima (digitale, secondi e data) per ciò che manca o non vale. */
export function clockOpts(state: unknown): ClockOpts {
  const s = (state && typeof state === 'object' ? state : {}) as Partial<Record<keyof ClockOpts, unknown>>;
  return {
    style: CLOCK_STYLES.includes(s.style as ClockStyle) ? (s.style as ClockStyle) : 'digital',
    seconds: s.seconds !== false,
    date: s.date !== false,
    format: HOUR_FORMATS.includes(s.format as HourFormat) ? (s.format as HourFormat) : 'auto',
  };
}

/** Vero se l'ora si legge a 12 ore: dalla scelta, o (in «auto») dall'uso della lingua. */
export function twelveHour(format: HourFormat, locale: string): boolean {
  if (format !== 'auto') return format === '12';
  try {
    return new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 === true;
  } catch {
    return false;
  }
}

/** Angoli (gradi, da mezzogiorno in senso orario) delle tre lancette; ore e minuti avanzano in modo continuo. */
export function handAngles(h: number, m: number, s: number) {
  return { hour: (h % 12) * 30 + m * 0.5 + s / 120, minute: m * 6 + s * 0.1, second: s * 6 };
}

/** Una colonna dell'orologio binario: la cifra decimale che rappresenta e quante righe (bit) ha. */
export interface BinCol { digit: number; rows: number }

/**
 * Orologio binario (BCD): ogni cifra di ore, minuti e secondi in una colonna. Le decine hanno meno righe perché non
 * superano 2 (ore), 5 (minuti e secondi). Ritorna i gruppi [ore, minuti, secondi?], due colonne ciascuno.
 */
export function binaryGroups(h: number, m: number, s: number, opts: { seconds: boolean; twelve: boolean }): BinCol[][] {
  const hour = opts.twelve ? h % 12 || 12 : h;
  const pair = (n: number, tensRows: number): BinCol[] => [{ digit: Math.floor(n / 10), rows: tensRows }, { digit: n % 10, rows: 4 }];
  return [pair(hour, 2), pair(m, 3), ...(opts.seconds ? [pair(s, 3)] : [])];
}

/** I bit di una cifra dall'alto (peso maggiore) al basso, per le ultime `rows` righe: 8, 4, 2, 1. */
export function bits(digit: number, rows: number): boolean[] {
  return [8, 4, 2, 1].slice(4 - rows).map((w) => (digit & w) !== 0);
}
