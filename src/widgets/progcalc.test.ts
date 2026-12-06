import { describe, expect, it } from 'vitest';
import { initialProg, inBase, pressProg, validDigit } from './progcalc';

const run = (keys: string[], from = initialProg()) => keys.reduce(pressProg, from);

describe('calcolatrice da programmatore', () => {
  it('calcola in decimale come una calcolatrice normale', () => {
    expect(run(['1', '2', '+', '3', '=']).display).toBe('15');
    expect(run(['7', '÷', '2', '=']).display).toBe('3'); // divisione intera
    expect(run(['7', '±', '÷', '2', '=']).display).toBe('-3'); // tronca verso lo zero
    expect(run(['5', '÷', '0', '=']).display).toBe('Error');
    expect(run(['5', '÷', '0', '=', '4']).display).toBe('4');
  });

  it('cambia base mantenendo il valore, e accetta solo le cifre della base', () => {
    const hex = run(['2', '5', '5', 'HEX']);
    expect(hex.display).toBe('FF');
    expect(run(['BIN'], hex).display).toBe('11111111');
    expect(run(['OCT'], hex).display).toBe('377');
    expect(run(['DEC'], hex).display).toBe('255');
    expect(validDigit('F', 16)).toBe(true);
    expect(validDigit('F', 10)).toBe(false);
    expect(validDigit('2', 2)).toBe(false);
    expect(run(['BIN', '1', '2', '0', '1']).display).toBe('101'); // il 2 non esiste in binario
  });

  it('scrive in esadecimale e calcola', () => {
    expect(run(['HEX', 'F', 'F', '+', '1', '=']).display).toBe('100');
    expect(inBase(run(['HEX', 'F', 'F']), 10)).toBe('255');
    expect(inBase(run(['1', '0']), 2)).toBe('1010');
  });

  it('operazioni sui bit', () => {
    expect(run(['1', '2', 'AND', '1', '0', '=']).display).toBe('8');
    expect(run(['1', '2', 'OR', '3', '=']).display).toBe('15');
    expect(run(['1', '2', 'XOR', '1', '0', '=']).display).toBe('6');
    expect(run(['1', '<<', '4', '=']).display).toBe('16');
    expect(run(['2', '5', '6', '>>', '4', '=']).display).toBe('16');
    expect(run(['0', 'NOT']).display).toBe('-1');
  });

  it('i numeri sono a 64 bit con segno: oltre il massimo si gira', () => {
    expect(run(['9', '2', '2', '3', '3', '7', '2', '0', '3', '6', '8', '5', '4', '7', '7', '5', '8', '0', '7', '+', '1', '=']).display).toBe('-9223372036854775808');
  });

  it('AC riparte da zero tenendo la base; ⌫ toglie una cifra', () => {
    expect(run(['HEX', 'A', 'AC'])).toMatchObject({ base: 16, display: '0' });
    expect(run(['1', '2', '3', '⌫']).display).toBe('12');
  });
});
