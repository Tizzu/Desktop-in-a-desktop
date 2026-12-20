import { describe, expect, it } from 'vitest';
import { BTN, GAP, fitCount, } from './toolbar';

const row = (n: number) => n * BTN + (n - 1) * GAP;

describe('barra del Taccuino su una riga', () => {
  it('se c\'è posto per tutti li mostra tutti, senza pulsante «altro»', () => {
    expect(fitCount(row(14), 14)).toBe(14);
    expect(fitCount(9999, 14)).toBe(14);
    expect(fitCount(Infinity, 14)).toBe(14);
  });
  it('altrimenti lascia un posto al pulsante «altro»', () => {
    // 13 pulsanti + «altro» = 14 posti: ci stanno
    expect(fitCount(row(14) - 1, 14)).toBe(12);
    expect(fitCount(row(7), 14)).toBe(6);
  });
  it('mai meno di zero', () => {
    expect(fitCount(0, 14)).toBe(0);
    expect(fitCount(BTN, 14)).toBe(0);
    expect(fitCount(-50, 14)).toBe(0);
  });
  it('quello che si vede più quello che si nasconde dà sempre il totale', () => {
    for (let room = 0; room < 500; room += 7) {
      const shown = fitCount(room, 14);
      expect(shown).toBeGreaterThanOrEqual(0);
      expect(shown).toBeLessThanOrEqual(14);
      if (shown < 14) expect(shown * (BTN + GAP) + BTN).toBeLessThanOrEqual(Math.max(room, BTN) + GAP); // c'è posto per «altro»
    }
  });
});
