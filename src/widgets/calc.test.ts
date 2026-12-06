import { describe, expect, it } from 'vitest';
import { initialCalc, press } from './calc';

const run = (keys: string[]) => keys.reduce(press, initialCalc()).display;

describe('calcolatrice', () => {
  it('somma e concatena le operazioni', () => {
    expect(run(['1', '2', '+', '3', '=']).toString()).toBe('15');
    expect(run(['2', '+', '3', '×', '4', '='])).toBe('20');
  });
  it('gestisce decimali senza errori di virgola mobile', () => {
    expect(run(['0', '.', '1', '+', '0', '.', '2', '='])).toBe('0.3');
  });
  it('segnala la divisione per zero e riparte dopo un tasto', () => {
    expect(run(['5', '÷', '0', '='])).toBe('Error');
    expect(run(['5', '÷', '0', '=', '7'])).toBe('7');
  });
  it('supporta cambio segno, percentuale e cancellazione', () => {
    expect(run(['5', '±'])).toBe('-5');
    expect(run(['5', '0', '%'])).toBe('0.5');
    expect(run(['1', '2', '3', '⌫'])).toBe('12');
    expect(run(['9', 'C'])).toBe('0');
  });
  it('potenza e funzioni scientifiche', () => {
    expect(run(['2', '^', '1', '0', '='])).toBe('1024');
    expect(run(['9', '√'])).toBe('3');
    expect(run(['1', '2', 'x²'])).toBe('144');
    expect(run(['4', '1/x'])).toBe('0.25');
    expect(run(['5', 'n!'])).toBe('120');
    expect(run(['1', '0', '0', 'log'])).toBe('2');
    expect(run(['e', 'ln'])).toBe('1');
    expect(run(['π'])).toBe('3.14159265359');
  });
  it('seno e coseno in gradi (di serie) e in radianti, senza resti di calcolo', () => {
    expect(run(['3', '0', 'sin'])).toBe('0.5');
    expect(run(['1', '8', '0', 'sin'])).toBe('0');
    expect(run(['9', '0', 'cos'])).toBe('0');
    expect(run(['6', '0', 'cos'])).toBe('0.5');
    expect(run(['4', '5', 'tan'])).toBe('1');
    expect(run(['9', '0', 'tan'])).toBe('Error');
    const rad = (keys: string[]) => keys.reduce(press, { ...initialCalc(), angle: 'rad' as const }).display;
    expect(rad(['0', 'sin'])).toBe('0');
    expect(rad(['1', 'sin'])).toBe('0.841470984808');
  });
  it('le funzioni fuori dominio danno errore', () => {
    for (const keys of [['3', '±', '√'], ['0', '1/x'], ['0', 'ln'], ['2', '±', 'log'], ['3', '.', '5', 'n!'], ['1', '7', '1', 'n!']]) expect(run(keys), keys.join(' ')).toBe('Error');
  });
  it('la funzione agisce sul secondo operando senza perdere l’operazione in corso', () => {
    expect(run(['1', '0', '+', '9', '√', '='])).toBe('13');
  });
});
