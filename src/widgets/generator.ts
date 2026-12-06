/** Generatore di password, UUID e testo di prova. Il caso viene da `crypto.getRandomValues` (iniettabile nei test). */
export type Rand = (n: number) => number;

/** Intero casuale in [0, n), senza distorsioni. */
export const secureRand: Rand = (n) => {
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0]! >= limit);
  return buf[0]! % n;
};

export interface PasswordOpts { length: number; lower: boolean; upper: boolean; digits: boolean; symbols: boolean }

export const MIN_LENGTH = 4;
export const MAX_LENGTH = 64;

const POOLS = {
  lower: 'abcdefghijkmnopqrstuvwxyz', // senza la l, che si confonde con 1 e I
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', // senza I e O
  digits: '23456789', // senza 0 e 1
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
};

/** Password con almeno un carattere per ogni gruppo scelto (se nessuno, minuscole). */
export function makePassword(o: PasswordOpts, rand: Rand = secureRand): string {
  const groups = (['lower', 'upper', 'digits', 'symbols'] as const).filter((k) => o[k]).map((k) => POOLS[k]);
  if (!groups.length) groups.push(POOLS.lower);
  const length = Math.max(MIN_LENGTH, Math.min(MAX_LENGTH, Math.floor(o.length) || MIN_LENGTH));
  const all = groups.join('');
  const chars = groups.map((g) => g[rand(g.length)]!);
  while (chars.length < length) chars.push(all[rand(all.length)]!);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}

/** Quanto è "forte" una password: bit di entropia stimati dalla lunghezza e dai gruppi usati. */
export function entropyBits(o: PasswordOpts): number {
  const size = (['lower', 'upper', 'digits', 'symbols'] as const).reduce((a, k) => a + (o[k] ? POOLS[k].length : 0), 0) || POOLS.lower.length;
  return Math.round(Math.max(MIN_LENGTH, Math.min(MAX_LENGTH, o.length)) * Math.log2(size));
}

const WORDS = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud '
  + 'exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur').split(' ');

export const MAX_WORDS = 500;

/** Testo di prova di `words` parole, in frasi con la maiuscola e il punto. */
export function lorem(words: number, rand: Rand = secureRand): string {
  const n = Math.max(1, Math.min(MAX_WORDS, Math.floor(words) || 1));
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(WORDS[rand(WORDS.length)]!);
  const sentences: string[] = [];
  for (let i = 0; i < out.length;) {
    const len = Math.min(out.length - i, 5 + rand(7));
    const s = out.slice(i, i + len).join(' ');
    sentences.push(s[0]!.toUpperCase() + s.slice(1) + '.');
    i += len;
  }
  return sentences.join(' ');
}
