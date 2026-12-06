import { describe, expect, it } from 'vitest';
import { nextOccurrence } from './countdown';

const at = (y: number, m: number, d: number, h = 9, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();

describe('scadenze che si ripetono', () => {
  it('senza ripetizione, o ancora nel futuro, resta com’è', () => {
    expect(nextOccurrence(at(2026, 1, 1), 'none', at(2026, 6, 1))).toBe(at(2026, 1, 1));
    expect(nextOccurrence(at(2027, 1, 1), 'yearly', at(2026, 6, 1))).toBe(at(2027, 1, 1));
    expect(Number.isNaN(nextOccurrence(NaN, 'weekly', 0))).toBe(true);
  });

  it('ogni settimana passa alla prossima, alla stessa ora', () => {
    // 5 gennaio 2026 è un lunedì: il lunedì dopo il 7 è il 12.
    expect(nextOccurrence(at(2026, 1, 5, 18, 30), 'weekly', at(2026, 1, 7))).toBe(at(2026, 1, 12, 18, 30));
  });

  it('ogni mese accorcia il giorno nei mesi corti', () => {
    expect(nextOccurrence(at(2026, 1, 31), 'monthly', at(2026, 2, 10))).toBe(at(2026, 2, 28));
    expect(nextOccurrence(at(2026, 1, 31), 'monthly', at(2026, 3, 1))).toBe(at(2026, 3, 31));
  });

  it('ogni anno (compleanni), anche il 29 febbraio', () => {
    expect(nextOccurrence(at(1990, 12, 24), 'yearly', at(2026, 12, 4))).toBe(at(2026, 12, 24));
    expect(nextOccurrence(at(1990, 12, 24), 'yearly', at(2026, 12, 25))).toBe(at(2027, 12, 24));
    expect(nextOccurrence(at(2024, 2, 29), 'yearly', at(2025, 1, 1))).toBe(at(2025, 2, 28));
  });

  it('la scadenza che cade proprio adesso vale ancora', () => {
    expect(nextOccurrence(at(2026, 1, 1), 'monthly', at(2026, 2, 1))).toBe(at(2026, 2, 1));
  });
});
