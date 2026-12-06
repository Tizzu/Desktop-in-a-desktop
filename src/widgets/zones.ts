/** Fusi orari: da che ora è qui a che ora è là, con l'ora legale giusta. */
export interface Wall { y: number; m: number; d: number; h: number; mi: number }

const fmtCache = new Map<string, Intl.DateTimeFormat>();
const formatter = (zone: string) => {
  let f = fmtCache.get(zone);
  if (!f) fmtCache.set(zone, (f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })));
  return f;
};

/** Data e ora del muro (l'orologio di quel posto) nell'istante dato. */
export function wallTime(instant: number, zone: string): Wall {
  const p = Object.fromEntries(formatter(zone).formatToParts(new Date(instant)).map((x) => [x.type, Number(x.value)]));
  return { y: p.year!, m: p.month!, d: p.day!, h: p.hour!, mi: p.minute! };
}

const asUtc = (w: Wall) => Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi);
const offset = (instant: number, zone: string) => asUtc(wallTime(instant, zone)) - Math.floor(instant / 60_000) * 60_000;

/** L'istante in cui l'orologio di `zone` segna `w` (per orari che non esistono nel cambio d'ora ripiega sul più vicino). */
export function instantFor(w: Wall, zone: string): number {
  const guess = asUtc(w);
  const first = guess - offset(guess, zone);
  return guess - offset(first, zone);
}

export interface Converted { h: number; mi: number; /** giorni di differenza dalla data di partenza (−1, 0, +1…) */ dayDiff: number }

/** Che ora è in `to` quando in `from`, nel giorno `day`, sono le `hhmm`. */
export function convert(day: Pick<Wall, 'y' | 'm' | 'd'>, hhmm: string, from: string, to: string): Converted | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  const at = instantFor({ ...day, h: Number(m[1]), mi: Number(m[2]) }, from);
  const w = wallTime(at, to);
  return { h: w.h, mi: w.mi, dayDiff: Math.round((Date.UTC(w.y, w.m - 1, w.d) - Date.UTC(day.y, day.m - 1, day.d)) / 86_400_000) };
}

/** Orario di lavoro (9–18): per vedere subito se una riunione è a un'ora ragionevole. */
export const isWorkHour = (h: number) => h >= 9 && h < 18;

export const pad = (n: number) => String(n).padStart(2, '0');
