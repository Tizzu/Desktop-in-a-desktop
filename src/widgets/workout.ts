/** Allenamento: esercizi con serie e ripetizioni; si spunta ogni serie fatta e parte il recupero. */
export interface Exercise { id: string; name: string; sets: number; reps: number; done: number }

export const MAX_SETS = 12;
export const MAX_REPS = 999;
export const REST_CHOICES = [30, 45, 60, 90, 120, 180];

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(n) || lo));

export const newExercise = (name: string): Exercise => ({ id: crypto.randomUUID(), name, sets: 3, reps: 10, done: 0 });

/** Tocco sulla serie `i` (da 0): se era già fatta si torna indietro fino a lì, altrimenti si segna fatta. `rest` è vero se serve un recupero (serie nuova, non l'ultima). */
export function tapSet(ex: Exercise, i: number): { exercise: Exercise; rest: boolean } {
  if (i < ex.done) return { exercise: { ...ex, done: i }, rest: false };
  const done = Math.min(ex.sets, i + 1);
  return { exercise: { ...ex, done }, rest: done < ex.sets };
}

/** Cambia il numero di serie (o di ripetizioni), tenendo coerenti le serie già fatte. */
export const setSets = (ex: Exercise, sets: number): Exercise => {
  const n = clamp(sets, 1, MAX_SETS);
  return { ...ex, sets: n, done: Math.min(ex.done, n) };
};
export const setReps = (ex: Exercise, reps: number): Exercise => ({ ...ex, reps: clamp(reps, 1, MAX_REPS) });

/** Nuova sessione: tutte le serie da rifare. */
export const resetSession = (list: Exercise[]): Exercise[] => list.map((e) => (e.done ? { ...e, done: 0 } : e));

export const sessionProgress = (list: Exercise[]) => ({
  done: list.reduce((a, e) => a + e.done, 0),
  total: list.reduce((a, e) => a + e.sets, 0),
});
