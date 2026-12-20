/**
 * Feste: per qualche giorno l'interfaccia può vestirsi a tema (colori) e far cadere qualche particella dietro i widget
 * (animazione). Sono due scelte separate e spente di partenza; ogni festa si può anche escludere. Le date si calcolano,
 * quindi non scadono mai. Qui c'è solo la logica pura: i colori stanno in styles.css (`data-festival`).
 */
export type FestivalId = 'winter' | 'summer' | 'newyear' | 'valentine' | 'halloween';

export interface Festival {
  id: FestivalId;
  /** Nome mostrato nelle impostazioni (con i giorni). */
  label: string;
  /** Icona e breve descrizione di cosa fa l'animazione, per la scheda nelle impostazioni. */
  icon: string;
  blurb: string;
  /** Particelle che cadono (o salgono); vuoto se l'animazione è disegnata (fuochi d'artificio, mare e sole). */
  glyphs: string[];
  /** Le particelle salgono invece di cadere. */
  rising?: boolean;
}

export const FESTIVALS: Festival[] = [
  { id: 'halloween', label: 'Halloween (31 Oct)', icon: '🎃', blurb: 'Bats fly across the desk while pumpkins and ghosts fall', glyphs: ['🎃', '👻'] },
  { id: 'winter', label: 'Winter holidays (15 Dec – 6 Jan)', icon: '❄️', blurb: 'Snowflakes fall softly', glyphs: ['❄', '❅', '❆'] },
  { id: 'newyear', label: 'New Year (31 Dec – 1 Jan)', icon: '🎆', blurb: 'Fireworks burst across the desk', glyphs: [] },
  { id: 'valentine', label: 'Valentine\'s Day (14 Feb)', icon: '💗', blurb: 'Hearts float up', glyphs: ['♥', '💗', '💕'], rising: true },
  { id: 'summer', label: 'Summer holidays (August)', icon: '🏖️', blurb: 'The sea along the bottom, and a sun or a moon in the corner', glyphs: [] },
];

export const FESTIVAL_IDS: FestivalId[] = FESTIVALS.map((f) => f.id);

/**
 * La festa in corso alla data data (ora locale), se c'è e non è tra quelle escluse. Capodanno prende il posto delle
 * feste d'inverno nei suoi due giorni; se è escluso, quei giorni restano delle feste d'inverno.
 */
export function activeFestival(date: Date, off: readonly string[] = []): Festival | null {
  const m = date.getMonth(), d = date.getDate();
  const matches: Record<FestivalId, boolean> = {
    halloween: m === 9 && d === 31,
    valentine: m === 1 && d === 14,
    newyear: (m === 11 && d === 31) || (m === 0 && d === 1),
    winter: (m === 11 && d >= 15) || (m === 0 && d <= 6),
    summer: m === 7,
  };
  // In ordine di priorità: la prima che corrisponde e non è esclusa.
  for (const id of ['halloween', 'valentine', 'newyear', 'winter', 'summer'] as const) {
    if (matches[id] && !off.includes(id)) return FESTIVALS.find((f) => f.id === id)!;
  }
  return null;
}

/** La festa in corso oggi (giorni = 0) o la prossima, con i giorni che mancano; null se sono tutte escluse. */
export function nextFestival(from: Date, off: readonly string[] = []): { festival: Festival; days: number } | null {
  for (let i = 0; i <= 366; i++) {
    const festival = activeFestival(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12), off);
    if (festival) return { festival, days: i };
  }
  return null;
}

/** Cielo delle vacanze estive: scelta dell'utente ('auto' = secondo l'ora). */
export type SummerSky = 'auto' | 'sun' | 'moon';
export const SUMMER_SKIES: SummerSky[] = ['auto', 'sun', 'moon'];

/** Cosa c'è in cielo alla data data: con 'auto' il sole dalle 7 alle 20 (ora locale), la luna il resto. */
export function skyAt(date: Date, pref: SummerSky = 'auto'): 'sun' | 'moon' {
  if (pref !== 'auto') return pref;
  const h = date.getHours();
  return h >= 7 && h < 20 ? 'sun' : 'moon';
}

// Anteprima: una festa forzata, per vederla fuori stagione (colori e animazione insieme, a prescindere dalle impostazioni).
// Vive solo in memoria: non si salva, non si sincronizza e sparisce con la scheda.
let preview: FestivalId | null = null;
const listeners = new Set<() => void>();
export const getFestivalPreview = () => preview;
export function setFestivalPreview(id: FestivalId | null) {
  preview = id;
  listeners.forEach((l) => l());
}
export function subscribeFestivalPreview(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
