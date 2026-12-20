/** Fusi orari: da che ora è qui a che ora è là, con l'ora legale giusta. */
export interface Wall { y: number; m: number; d: number; h: number; mi: number }

export const pad = (n: number) => String(n).padStart(2, '0');

const fmtCache = new Map<string, Intl.DateTimeFormat>();
const formatter = (zone: string) => {
  let f = fmtCache.get(zone);
  if (!f) fmtCache.set(zone, (f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })));
  return f;
};

/** I posti che si possono aggiungere: fuso (nome IANA) → nome inglese, che l'interfaccia traduce. */
export const CITIES: Record<string, string> = {
  'UTC': 'UTC',
  // Europa
  'Europe/Rome': 'Rome',
  'Europe/London': 'London',
  'Europe/Dublin': 'Dublin',
  'Europe/Lisbon': 'Lisbon',
  'Europe/Madrid': 'Madrid',
  'Europe/Paris': 'Paris',
  'Europe/Brussels': 'Brussels',
  'Europe/Amsterdam': 'Amsterdam',
  'Europe/Berlin': 'Berlin',
  'Europe/Zurich': 'Zurich',
  'Europe/Vienna': 'Vienna',
  'Europe/Prague': 'Prague',
  'Europe/Budapest': 'Budapest',
  'Europe/Warsaw': 'Warsaw',
  'Europe/Copenhagen': 'Copenhagen',
  'Europe/Oslo': 'Oslo',
  'Europe/Stockholm': 'Stockholm',
  'Europe/Helsinki': 'Helsinki',
  'Atlantic/Reykjavik': 'Reykjavik',
  'Europe/Athens': 'Athens',
  'Europe/Istanbul': 'Istanbul',
  'Europe/Kiev': 'Kyiv',
  'Europe/Moscow': 'Moscow',
  // Americhe
  'America/New_York': 'New York',
  'America/Toronto': 'Toronto',
  'America/Chicago': 'Chicago',
  'America/Denver': 'Denver',
  'America/Los_Angeles': 'Los Angeles',
  'America/Vancouver': 'Vancouver',
  'America/Anchorage': 'Anchorage',
  'Pacific/Honolulu': 'Honolulu',
  'America/Halifax': 'Halifax',
  'America/Mexico_City': 'Mexico City',
  'America/Havana': 'Havana',
  'America/Bogota': 'Bogotá',
  'America/Lima': 'Lima',
  'America/Caracas': 'Caracas',
  'America/Santiago': 'Santiago',
  'America/Argentina/Buenos_Aires': 'Buenos Aires',
  'America/Sao_Paulo': 'São Paulo',
  // Africa
  'Africa/Casablanca': 'Casablanca',
  'Africa/Lagos': 'Lagos',
  'Africa/Accra': 'Accra',
  'Africa/Cairo': 'Cairo',
  'Africa/Nairobi': 'Nairobi',
  'Africa/Johannesburg': 'Johannesburg',
  // Asia
  'Asia/Jerusalem': 'Jerusalem',
  'Asia/Riyadh': 'Riyadh',
  'Asia/Dubai': 'Dubai',
  'Asia/Tehran': 'Tehran',
  'Asia/Karachi': 'Karachi',
  'Asia/Kolkata': 'Mumbai',
  'Asia/Kathmandu': 'Kathmandu',
  'Asia/Dhaka': 'Dhaka',
  'Asia/Bangkok': 'Bangkok',
  'Asia/Jakarta': 'Jakarta',
  'Asia/Singapore': 'Singapore',
  'Asia/Hong_Kong': 'Hong Kong',
  'Asia/Shanghai': 'Shanghai',
  'Asia/Manila': 'Manila',
  'Asia/Taipei': 'Taipei',
  'Asia/Seoul': 'Seoul',
  'Asia/Tokyo': 'Tokyo',
  // Oceania
  'Australia/Perth': 'Perth',
  'Australia/Adelaide': 'Adelaide',
  'Australia/Brisbane': 'Brisbane',
  'Australia/Sydney': 'Sydney',
  'Pacific/Auckland': 'Auckland',
  'Pacific/Fiji': 'Fiji',
};

/**
 * Un posto scelto a mano: un nome e uno scarto fisso dal UTC (non segue l'ora legale). Si salva come una sola stringa
 * "utc+05:45|Kathmandu", così sta nell'elenco dei fusi accanto a quelli con nome (es. "Europe/Rome").
 */
export interface Custom { offset: string; minutes: number; name: string }

const CUSTOM = /^utc([+-])(\d{2}):(\d{2})\|(.+)$/;

export function parseCustom(id: string): Custom | null {
  const m = CUSTOM.exec(id);
  if (!m) return null;
  const minutes = (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
  return { offset: `${m[1]}${m[2]}:${m[3]}`, minutes, name: m[4]! };
}

/** L'identificatore di un posto scelto a mano, o null se il nome è vuoto o lo scarto non è valido. */
export function customId(name: string, offset: string): string | null {
  const clean = name.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  const id = `utc${offset}|${clean}`;
  return clean && parseCustom(id) ? id : null;
}

/** Gli scarti dal UTC che esistono davvero: ogni mezz'ora da −12:00 a +14:00, più i tre da tre quarti d'ora. */
export const OFFSETS: string[] = [...Array.from({ length: 53 }, (_, i) => -720 + i * 30), 345, 525, 765]
  .sort((a, b) => a - b)
  .map((min) => `${min < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(min) / 60))}:${pad(Math.abs(min) % 60)}`);

/** Come leggere il posto con `Intl`: un fuso con nome si legge com'è; uno scarto fisso si legge in UTC spostato di tanti ms. */
export function view(zone: string): { tz: string; shift: number } {
  const c = parseCustom(zone);
  return c ? { tz: 'UTC', shift: c.minutes * 60_000 } : { tz: zone, shift: 0 };
}

/** Data e ora del muro (l'orologio di quel posto) nell'istante dato. */
export function wallTime(instant: number, zone: string): Wall {
  const v = view(zone);
  const p = Object.fromEntries(formatter(v.tz).formatToParts(new Date(instant + v.shift)).map((x) => [x.type, Number(x.value)]));
  return { y: p.year!, m: p.month!, d: p.day!, h: p.hour!, mi: p.minute! };
}

const asUtc = (w: Wall) => Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi);
const offset = (instant: number, zone: string) => asUtc(wallTime(instant, zone)) - Math.floor(instant / 60_000) * 60_000;

/** L'istante in cui l'orologio di `zone` segna `w` (per orari che non esistono nel cambio d'ora ripiega sul più vicino). */
export function instantFor(w: Wall, zone: string): number {
  const c = parseCustom(zone);
  if (c) return asUtc(w) - c.minutes * 60_000; // scarto fisso: niente ora legale da considerare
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

