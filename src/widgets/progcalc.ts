/** Calcolatrice da programmatore: interi a 64 bit con segno, in base 2, 8, 10 o 16. I valori si conservano come testo decimale (BigInt non si esporta in JSON). */
export type Base = 2 | 8 | 10 | 16;
export const BASES: { base: Base; label: string }[] = [{ base: 16, label: 'HEX' }, { base: 10, label: 'DEC' }, { base: 8, label: 'OCT' }, { base: 2, label: 'BIN' }];

export type ProgOp = '+' | '−' | '×' | '÷' | 'AND' | 'OR' | 'XOR' | '<<' | '>>';
const OPS: string[] = ['+', '−', '×', '÷', 'AND', 'OR', 'XOR', '<<', '>>'];

export interface ProgState {
  base: Base;
  /** Quel che si vede, nella base scelta. */
  display: string;
  /** Primo operando (decimale) in attesa dell'operazione. */
  acc: string | null;
  op: ProgOp | null;
  fresh: boolean;
}

export const initialProg = (): ProgState => ({ base: 10, display: '0', acc: null, op: null, fresh: true });

const wrap = (v: bigint) => BigInt.asIntN(64, v);
const PREFIX: Record<Base, string> = { 2: '0b', 8: '0o', 10: '', 16: '0x' };

/** Valore di un testo scritto nella base data (con meno eventuale). */
export function parseIn(text: string, base: Base): bigint {
  const neg = text.startsWith('-');
  const digits = neg ? text.slice(1) : text;
  const v = BigInt(PREFIX[base] + (digits === '' ? '0' : digits));
  return wrap(neg ? -v : v);
}

export const toBase = (v: bigint, base: Base): string => (v < 0n ? '-' : '') + (v < 0n ? -v : v).toString(base).toUpperCase();

/** Il valore mostrato, nella base che si vuole (per le letture in tutte le basi). */
export const inBase = (s: ProgState, base: Base): string => toBase(parseIn(s.display, s.base), base);

const digitValue = (k: string) => (/^[0-9A-F]$/.test(k) ? parseInt(k, 16) : -1);
/** Vero se la cifra esiste nella base. */
export const validDigit = (k: string, base: Base) => digitValue(k) >= 0 && digitValue(k) < base;

function compute(a: bigint, b: bigint, op: ProgOp): bigint | null {
  switch (op) {
    case '+': return wrap(a + b);
    case '−': return wrap(a - b);
    case '×': return wrap(a * b);
    case '÷': return b === 0n ? null : wrap(a / b); // la divisione tronca verso lo zero
    case 'AND': return a & b;
    case 'OR': return a | b;
    case 'XOR': return a ^ b;
    case '<<': return wrap(a << BigInt(Math.max(0, Math.min(63, Number(b)))));
    case '>>': return a >> BigInt(Math.max(0, Math.min(63, Number(b))));
  }
}

const MAX_LEN = 64;

/** Applica un tasto: cifre, operazioni, NOT, ±, =, AC, ⌫ e il cambio di base (HEX, DEC, OCT, BIN). */
export function pressProg(state: ProgState, key: string): ProgState {
  let s = state;
  if (s.display === 'Error') {
    if (key === 'AC') return { ...initialProg(), base: s.base };
    s = { ...initialProg(), base: s.base };
  }
  const bar = BASES.find((b) => b.label === key);
  if (bar) return { ...s, base: bar.base, display: toBase(parseIn(s.display, s.base), bar.base) };

  if (validDigit(key, s.base)) {
    if (s.fresh) return { ...s, display: key, fresh: false };
    if (s.display.replace('-', '').length >= MAX_LEN) return s;
    const raw = s.display === '0' ? key : s.display + key;
    return { ...s, display: toBase(parseIn(raw, s.base), s.base) }; // normalizza: un numero troppo grande "gira" come nei 64 bit veri
  }
  if (OPS.includes(key)) {
    const op = key as ProgOp;
    if (s.op && s.acc !== null && !s.fresh) {
      const r = compute(BigInt(s.acc), parseIn(s.display, s.base), s.op);
      return r === null ? { ...s, display: 'Error', acc: null, op: null, fresh: true } : { ...s, display: toBase(r, s.base), acc: String(r), op, fresh: true };
    }
    return { ...s, acc: String(parseIn(s.display, s.base)), op, fresh: true };
  }
  if (key === '=') {
    if (!s.op || s.acc === null) return s;
    const r = compute(BigInt(s.acc), parseIn(s.display, s.base), s.op);
    return r === null ? { ...s, display: 'Error', acc: null, op: null, fresh: true } : { ...s, display: toBase(r, s.base), acc: null, op: null, fresh: true };
  }
  if (key === 'NOT') return { ...s, display: toBase(wrap(~parseIn(s.display, s.base)), s.base), fresh: true };
  if (key === '±') return { ...s, display: toBase(wrap(-parseIn(s.display, s.base)), s.base) };
  if (key === 'AC') return { ...initialProg(), base: s.base };
  if (key === '⌫') {
    if (s.fresh) return s;
    const d = s.display.slice(0, -1);
    return { ...s, display: d === '' || d === '-' ? '0' : d };
  }
  return s;
}
