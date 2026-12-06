import { describe, expect, it } from 'vitest';
import { discount, num, percentOf, ratio, tip } from './percent';

describe('percentuali', () => {
  it('X% di Y e quanto per cento', () => {
    expect(percentOf(15, 200)).toBe(30);
    expect(percentOf(7.5, 33)).toBe(2.48);
    expect(ratio(25, 200)).toBe(12.5);
    expect(ratio(1, 3)).toBe(33.33);
    expect(ratio(5, 0)).toBeNull();
  });

  it('sconto: risparmio e prezzo finale', () => {
    expect(discount(80, 25)).toEqual({ saved: 20, final: 60 });
    expect(discount(19.99, 15)).toEqual({ saved: 3, final: 16.99 });
    expect(discount(50, 0)).toEqual({ saved: 0, final: 50 });
  });

  it('mancia e conto diviso', () => {
    expect(tip(100, 10, 4)).toEqual({ tip: 10, total: 110, perPerson: 27.5 });
    expect(tip(47.5, 15, 3)).toEqual({ tip: 7.13, total: 54.63, perPerson: 18.21 });
    expect(tip(10, 10, 0).perPerson).toBe(11); // meno di una persona vale una
  });

  it('legge i numeri scritti nei campi', () => {
    expect(num('12,5')).toBe(12.5);
    expect(num(' 3 ')).toBe(3);
    expect(num('')).toBeNaN();
    expect(num('abc')).toBeNaN();
  });
});
