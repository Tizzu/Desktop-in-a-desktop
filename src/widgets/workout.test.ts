import { describe, expect, it } from 'vitest';
import { resetSession, sessionProgress, setReps, setSets, tapSet, type Exercise } from './workout';

const ex = (o: Partial<Exercise> = {}): Exercise => ({ id: 'a', name: 'Squat', sets: 3, reps: 10, done: 0, ...o });

describe('allenamento', () => {
  it('segna la serie fatta e chiede il recupero, tranne dopo l’ultima', () => {
    expect(tapSet(ex(), 0)).toEqual({ exercise: ex({ done: 1 }), rest: true });
    expect(tapSet(ex({ done: 1 }), 1).exercise.done).toBe(2);
    expect(tapSet(ex({ done: 2 }), 2)).toEqual({ exercise: ex({ done: 3 }), rest: false });
  });

  it('toccando una serie già fatta si torna indietro, senza recupero', () => {
    expect(tapSet(ex({ done: 3 }), 1)).toEqual({ exercise: ex({ done: 1 }), rest: false });
  });

  it('toccando più avanti segna anche le precedenti', () => {
    expect(tapSet(ex(), 2).exercise.done).toBe(3);
  });

  it('cambiare le serie tiene coerente quelle fatte e resta nei limiti', () => {
    expect(setSets(ex({ done: 3 }), 2).done).toBe(2);
    expect(setSets(ex(), 0).sets).toBe(1);
    expect(setSets(ex(), 99).sets).toBe(12);
    expect(setReps(ex(), -4).reps).toBe(1);
    expect(setReps(ex(), 12.9).reps).toBe(12);
  });

  it('nuova sessione e avanzamento', () => {
    const list = [ex({ done: 2 }), ex({ id: 'b', sets: 4, done: 4 })];
    expect(sessionProgress(list)).toEqual({ done: 6, total: 7 });
    expect(resetSession(list).map((e) => e.done)).toEqual([0, 0]);
  });
});
