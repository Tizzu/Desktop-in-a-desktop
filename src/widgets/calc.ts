export type Op = '+' | '−' | '×' | '÷' | '^';

export interface CalcState {
  display: string;
  acc: number | null;
  op: Op | null;
  /** Il prossimo tasto numerico inizia un nuovo numero. */
  fresh: boolean;
  /** Unità degli angoli per sin, cos e tan (assente = gradi). */
  angle?: 'deg' | 'rad';
}

export const initialCalc = (): CalcState => ({ display: '0', acc: null, op: null, fresh: true });

const OPS = ['+', '−', '×', '÷', '^'];

/** Tasti della calcolatrice scientifica che agiscono sul numero mostrato. */
export const UNARY = ['sin', 'cos', 'tan', '√', 'x²', '1/x', 'ln', 'log', 'n!', 'π', 'e'];
const MAX_DIGITS = 15;

function compute(a: number, b: number, op: Op): number {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? NaN : a / b;
    case '^': return Math.pow(a, b);
  }
}

const factorial = (n: number) => {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};

/** Il risultato di una funzione scientifica; i resti di calcolo vicini a zero (sin 180° = 1e-16) diventano zero. */
function unary(key: string, x: number, angle: 'deg' | 'rad'): number {
  const rad = angle === 'deg' ? (x * Math.PI) / 180 : x;
  const r = (() => {
    switch (key) {
      case 'sin': return Math.sin(rad);
      case 'cos': return Math.cos(rad);
      case 'tan': return angle === 'deg' && Math.abs(((x % 180) + 180) % 180 - 90) < 1e-9 ? NaN : Math.tan(rad);
      case '√': return x < 0 ? NaN : Math.sqrt(x);
      case 'x²': return x * x;
      case '1/x': return x === 0 ? NaN : 1 / x;
      case 'ln': return x <= 0 ? NaN : Math.log(x);
      case 'log': return x <= 0 ? NaN : Math.log10(x);
      case 'n!': return factorial(x);
      case 'π': return Math.PI;
      case 'e': return Math.E;
      default: return NaN;
    }
  })();
  return Math.abs(r) < 1e-12 ? 0 : r;
}

const fmt = (n: number) => (Number.isFinite(n) ? String(parseFloat(n.toPrecision(12))) : 'Error');

/** Applica un tasto allo stato. Nessun eval: le quattro operazioni, la potenza e le funzioni scientifiche. */
export function press(state: CalcState, key: string): CalcState {
  let s = state;
  if (s.display === 'Error') {
    if (key === 'C') return initialCalc();
    s = initialCalc();
  }

  if (/^[0-9]$/.test(key)) {
    if (s.fresh) return { ...s, display: key, fresh: false };
    if (s.display.replace(/[-.]/g, '').length >= MAX_DIGITS) return s;
    return { ...s, display: s.display === '0' ? key : s.display + key };
  }
  if (key === '.') {
    if (s.fresh) return { ...s, display: '0.', fresh: false };
    return s.display.includes('.') ? s : { ...s, display: s.display + '.' };
  }
  if (OPS.includes(key)) {
    const op = key as Op;
    if (s.op && s.acc !== null && !s.fresh) {
      const result = compute(s.acc, Number(s.display), s.op);
      return { display: fmt(result), acc: Number.isFinite(result) ? result : null, op, fresh: true };
    }
    return { ...s, acc: Number(s.display), op, fresh: true };
  }
  if (key === '=') {
    if (!s.op || s.acc === null) return s;
    return { display: fmt(compute(s.acc, Number(s.display), s.op)), acc: null, op: null, fresh: true };
  }
  if (UNARY.includes(key)) return { ...s, display: fmt(unary(key, Number(s.display), s.angle ?? 'deg')), fresh: true };
  if (key === 'C') return initialCalc();
  if (key === '⌫') {
    if (s.fresh) return s;
    const d = s.display.slice(0, -1);
    return { ...s, display: d === '' || d === '-' ? '0' : d };
  }
  if (key === '±') {
    if (s.display === '0') return s;
    return { ...s, display: s.display.startsWith('-') ? s.display.slice(1) : '-' + s.display };
  }
  if (key === '%') return { ...s, display: fmt(Number(s.display) / 100), fresh: true };
  return s;
}
