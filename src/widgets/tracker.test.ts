import { describe, expect, it } from 'vitest';
import { chartPoints, fmtValue, MAX_ENTRIES, removeEntry, summary, upsertEntry } from './tracker';

describe('tracker di valori', () => {
  it('un valore al giorno, in ordine di data', () => {
    let e = upsertEntry([], '2026-12-04', 70);
    e = upsertEntry(e, '2026-12-02', 71);
    e = upsertEntry(e, '2026-12-04', 69.5); // stesso giorno: sostituisce
    expect(e).toEqual([{ day: '2026-12-02', value: 71 }, { day: '2026-12-04', value: 69.5 }]);
    expect(removeEntry(e, '2026-12-02')).toEqual([{ day: '2026-12-04', value: 69.5 }]);
  });

  it('non tiene più del limite, scartando i più vecchi', () => {
    let e = upsertEntry([], '2000-01-01', 0);
    for (let i = 1; i <= MAX_ENTRIES; i++) e = upsertEntry(e, `2001-${String(i).padStart(5, '0')}`, i);
    expect(e).toHaveLength(MAX_ENTRIES);
    expect(e[0]!.day).not.toBe('2000-01-01');
  });

  it('riassume ultimo, variazione, minimo e massimo', () => {
    expect(summary([])).toBeNull();
    expect(summary([{ day: 'a', value: 72 }, { day: 'b', value: 70 }, { day: 'c', value: 71 }])).toEqual({ last: 71, change: -1, min: 70, max: 72 });
  });

  it('calcola i punti del grafico: il valore più alto sta in alto', () => {
    const p = chartPoints([1, 3, 2], 100, 50, 5);
    expect(p[0]).toEqual([5, 45]);
    expect(p[1]).toEqual([50, 5]);
    expect(p[2]).toEqual([95, 25]);
    expect(chartPoints([4], 100, 50)).toEqual([[50, 25]]);
    expect(chartPoints([2, 2], 100, 50, 0)).toEqual([[0, 25], [100, 25]]);
    expect(chartPoints([], 100, 50)).toEqual([]);
  });

  it('formatta senza code di decimali', () => {
    expect(fmtValue(0.1 + 0.2)).toBe('0.3');
    expect(fmtValue(70)).toBe('70');
  });
});
