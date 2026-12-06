import { describe, expect, it } from 'vitest';
import { entropyBits, lorem, makePassword, secureRand, type PasswordOpts, type Rand } from './generator';

// Caso ripetibile (generatore congruenziale lineare): i test non devono dipendere dalla fortuna.
const seeded = (seed: number): Rand => { let s = seed; return (n) => { s = (s * 1664525 + 1013904223) % 2 ** 32; return Math.floor((s / 2 ** 32) * n); }; };
const all: PasswordOpts = { length: 16, lower: true, upper: true, digits: true, symbols: true };

describe('generatore', () => {
  it('la password ha la lunghezza chiesta e almeno un carattere per gruppo', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const p = makePassword({ ...all, length: 8 }, seeded(seed));
      expect(p).toHaveLength(8);
      expect(p).toMatch(/[a-z]/); expect(p).toMatch(/[A-Z]/); expect(p).toMatch(/[2-9]/); expect(p).toMatch(/[^a-zA-Z0-9]/);
    }
  });

  it('usa solo i gruppi scelti; senza nessuno ripiega sulle minuscole', () => {
    expect(makePassword({ length: 20, lower: false, upper: false, digits: true, symbols: false }, seeded(3))).toMatch(/^[2-9]{20}$/);
    expect(makePassword({ length: 10, lower: false, upper: false, digits: false, symbols: false }, seeded(3))).toMatch(/^[a-z]{10}$/);
  });

  it('tiene la lunghezza dentro i limiti', () => {
    expect(makePassword({ ...all, length: 1 })).toHaveLength(4);
    expect(makePassword({ ...all, length: 500 })).toHaveLength(64);
    expect(makePassword({ ...all, length: NaN })).toHaveLength(4);
  });

  it('con il caso vero due password non sono uguali', () => {
    expect(makePassword(all)).not.toBe(makePassword(all));
    for (let i = 0; i < 200; i++) expect(secureRand(7)).toBeLessThan(7);
  });

  it('stima l’entropia: più lunga e più gruppi, più forte', () => {
    expect(entropyBits({ ...all, length: 16 })).toBeGreaterThan(entropyBits({ ...all, length: 8 }));
    expect(entropyBits(all)).toBeGreaterThan(entropyBits({ ...all, symbols: false, upper: false }));
  });

  it('il testo di prova ha esattamente le parole chieste, in frasi', () => {
    const text = lorem(40, seeded(5));
    expect(text.replace(/[.]/g, '').split(' ')).toHaveLength(40);
    expect(text).toMatch(/^[A-Z]/);
    expect(text).toMatch(/\.$/);
    expect(lorem(0, seeded(1)).split(' ')).toHaveLength(1);
    expect(lorem(9999, seeded(1)).replace(/[.]/g, '').split(' ')).toHaveLength(500);
  });
});
