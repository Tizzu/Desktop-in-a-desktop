import { describe, expect, it } from 'vitest';
import { bits, binaryGroups, clockOpts, handAngles, twelveHour } from './clockfaces';

describe('stili dell\'orologio', () => {
  it('senza impostazioni resta l\'orologio di prima: digitale, con secondi e data', () => {
    expect(clockOpts({})).toEqual({ style: 'digital', seconds: true, date: true, format: 'auto' });
    expect(clockOpts(undefined)).toEqual(clockOpts({}));
    expect(clockOpts(null)).toEqual(clockOpts({}));
    expect(clockOpts('strano')).toEqual(clockOpts({}));
  });
  it('legge le scelte salvate e ignora i valori che non esistono', () => {
    expect(clockOpts({ style: 'binary', seconds: false, date: false, format: '12' })).toEqual({ style: 'binary', seconds: false, date: false, format: '12' });
    expect(clockOpts({ style: 'neon', format: '36', seconds: 'sì' }).style).toBe('digital');
    expect(clockOpts({ style: 'neon', format: '36', seconds: 'sì' }).format).toBe('auto');
    expect(clockOpts({ seconds: 'sì' }).seconds).toBe(true); // solo `false` lo spegne
  });

  it('12 o 24 ore: la scelta vince, «auto» segue la lingua', () => {
    expect(twelveHour('12', 'it')).toBe(true);
    expect(twelveHour('24', 'en-US')).toBe(false);
    expect(twelveHour('auto', 'en-US')).toBe(true);
    expect(twelveHour('auto', 'it')).toBe(false);
    expect(twelveHour('auto', 'lingua-che-non-esiste-!!')).toBe(false); // non cade
  });

  it('le lancette: a mezzogiorno e alle 3:00 e alle 10:08:30', () => {
    expect(handAngles(12, 0, 0)).toEqual({ hour: 0, minute: 0, second: 0 });
    expect(handAngles(15, 0, 0)).toEqual({ hour: 90, minute: 0, second: 0 }); // 15 = le 3
    expect(handAngles(10, 8, 30)).toEqual({ hour: 304.25, minute: 51, second: 180 });
    expect(handAngles(0, 59, 59).hour).toBeCloseTo(29.99, 1); // quasi all'una: la lancetta delle ore avanza piano
  });

  it('i bit di una cifra, dall\'alto: pesi 8, 4, 2, 1', () => {
    expect(bits(0, 4)).toEqual([false, false, false, false]);
    expect(bits(9, 4)).toEqual([true, false, false, true]);
    expect(bits(5, 4)).toEqual([false, true, false, true]);
    expect(bits(2, 2)).toEqual([true, false]); // le decine delle ore hanno solo i pesi 2 e 1
    expect(bits(5, 3)).toEqual([true, false, true]); // le decine dei minuti: 4, 2, 1
  });

  it('orologio binario: le colonne di ore, minuti e secondi', () => {
    const g = binaryGroups(15, 8, 30, { seconds: true, twelve: false });
    expect(g.map((x) => x.map((c) => c.digit))).toEqual([[1, 5], [0, 8], [3, 0]]);
    expect(g.map((x) => x.map((c) => c.rows))).toEqual([[2, 4], [3, 4], [3, 4]]);
    expect(binaryGroups(15, 8, 30, { seconds: false, twelve: false })).toHaveLength(2); // senza secondi
  });
  it('a 12 ore le 15 sono le 3 e mezzanotte è le 12', () => {
    expect(binaryGroups(15, 8, 30, { seconds: false, twelve: true })[0]!.map((c) => c.digit)).toEqual([0, 3]);
    expect(binaryGroups(0, 5, 0, { seconds: false, twelve: true })[0]!.map((c) => c.digit)).toEqual([1, 2]);
    expect(binaryGroups(12, 5, 0, { seconds: false, twelve: true })[0]!.map((c) => c.digit)).toEqual([1, 2]);
  });
});
