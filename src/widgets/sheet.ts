/** Tabella: celle di testo; somme e medie si calcolano sulle colonne di numeri. */
export type Grid = string[][];

export const MAX_ROWS = 100;
export const MAX_COLS = 12;

/** Numero scritto in una cella (accetta anche la virgola decimale); null se non lo è. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(/\s/g, '').replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

export const fmtNum = (n: number) => String(parseFloat(n.toPrecision(12)));

export interface ColumnStats { count: number; sum: number; avg: number }

/** Somma e media dei numeri di una colonna (le celle che non sono numeri non contano); null se non ce n'è nessuno. */
export function columnStats(rows: Grid, col: number): ColumnStats | null {
  const nums = rows.map((r) => parseNum(r[col] ?? '')).filter((n): n is number => n !== null);
  if (!nums.length) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return { count: nums.length, sum, avg: sum / nums.length };
}

export const emptyGrid = (rows: number, cols: number): Grid => Array.from({ length: rows }, () => Array<string>(cols).fill(''));

export const setCell = (rows: Grid, r: number, c: number, v: string): Grid =>
  rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row));

export const addRow = (rows: Grid): Grid => (rows.length >= MAX_ROWS ? rows : [...rows, Array<string>(rows[0]?.length ?? 1).fill('')]);
export const addCol = (rows: Grid): Grid => ((rows[0]?.length ?? 0) >= MAX_COLS ? rows : rows.map((r) => [...r, '']));
export const removeRow = (rows: Grid, r: number): Grid => (rows.length <= 1 ? rows : rows.filter((_, i) => i !== r));
export const removeCol = (rows: Grid, c: number): Grid => ((rows[0]?.length ?? 0) <= 1 ? rows : rows.map((row) => row.filter((_, j) => j !== c)));

/** Nome di colonna come nei fogli di calcolo: A, B, … Z, AA… */
export const colName = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : colName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));
