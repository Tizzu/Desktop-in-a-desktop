import { describe, expect, it } from 'vitest';
import { addCol, addRow, colName, columnStats, emptyGrid, fmtNum, MAX_COLS, MAX_ROWS, parseNum, removeCol, removeRow, setCell } from './sheet';

describe('tabella', () => {
  it('riconosce i numeri, anche con la virgola', () => {
    expect(parseNum('12')).toBe(12);
    expect(parseNum(' -3,5 ')).toBe(-3.5);
    expect(parseNum('.5')).toBe(0.5);
    expect(parseNum('abc')).toBeNull();
    expect(parseNum('')).toBeNull();
    expect(parseNum('1.2.3')).toBeNull();
    expect(parseNum('12 kg')).toBeNull();
  });

  it('somma e media ignorano le celle che non sono numeri', () => {
    const g = [['Pane', '1,5'], ['Latte', '2'], ['', 'x'], ['Totale?', '']];
    expect(columnStats(g, 1)).toEqual({ count: 2, sum: 3.5, avg: 1.75 });
    expect(columnStats(g, 0)).toBeNull();
    expect(columnStats([], 0)).toBeNull();
  });

  it('formatta senza errori di virgola mobile', () => {
    expect(fmtNum(0.1 + 0.2)).toBe('0.3');
    expect(fmtNum(1234)).toBe('1234');
  });

  it('modifica righe e colonne dentro i limiti', () => {
    let g = emptyGrid(2, 2);
    g = setCell(g, 1, 0, 'x');
    expect(g).toEqual([['', ''], ['x', '']]);
    expect(addRow(g)).toHaveLength(3);
    expect(addCol(g)[0]).toHaveLength(3);
    expect(removeRow(g, 0)).toEqual([['x', '']]);
    expect(removeCol(g, 1)).toEqual([[''], ['x']]);
    expect(removeRow(emptyGrid(1, 2), 0)).toHaveLength(1); // l'ultima riga resta
    expect(removeCol(emptyGrid(2, 1), 0)[0]).toHaveLength(1); // l'ultima colonna resta
    expect(emptyGrid(MAX_ROWS, 1)).toHaveLength(addRow(emptyGrid(MAX_ROWS, 1)).length);
    expect(addCol(emptyGrid(1, MAX_COLS))[0]).toHaveLength(MAX_COLS);
  });

  it('dà i nomi delle colonne', () => {
    expect([colName(0), colName(25), colName(26), colName(27)]).toEqual(['A', 'Z', 'AA', 'AB']);
  });
});
