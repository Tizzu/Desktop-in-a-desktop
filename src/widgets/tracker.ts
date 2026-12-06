/** Tracker di valori: un numero al giorno (peso, misure, risparmi…), con l'andamento. */
export interface Entry { day: string; value: number }

export const MAX_ENTRIES = 1000;
export const CHART_POINTS = 30;

/** Mette il valore di un giorno (sostituisce quello dello stesso giorno), in ordine di data. */
export function upsertEntry(entries: Entry[], day: string, value: number): Entry[] {
  const next = [...entries.filter((e) => e.day !== day), { day, value }].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  return next.slice(-MAX_ENTRIES);
}

export const removeEntry = (entries: Entry[], day: string): Entry[] => entries.filter((e) => e.day !== day);

export interface Summary { last: number; change: number; min: number; max: number }

/** Ultimo valore, variazione dal primo, minimo e massimo; null senza dati. */
export function summary(entries: Entry[]): Summary | null {
  if (!entries.length) return null;
  const values = entries.map((e) => e.value);
  return { last: values[values.length - 1]!, change: values[values.length - 1]! - values[0]!, min: Math.min(...values), max: Math.max(...values) };
}

/** Punti del grafico (coordinate in una scatola w×h con margine `pad`); con un valore solo, uno al centro. */
export function chartPoints(values: number[], w: number, h: number, pad = 6): [number, number][] {
  if (!values.length) return [];
  const min = Math.min(...values), max = Math.max(...values);
  return values.map((v, i) => [
    values.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (values.length - 1),
    max === min ? h / 2 : h - pad - ((v - min) * (h - 2 * pad)) / (max - min),
  ]);
}

export const fmtValue = (n: number) => String(parseFloat(n.toFixed(2)));
