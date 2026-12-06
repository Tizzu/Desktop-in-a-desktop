/** Contatore di testo: caratteri, parole, frasi, righe e tempo di lettura. */
export interface TextStats { chars: number; charsNoSpaces: number; words: number; sentences: number; lines: number; minutes: number }

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu;
export const WORDS_PER_MINUTE = 200;

export function textStats(text: string): TextStats {
  const words = (text.match(WORD) ?? []).length;
  return {
    chars: [...text].length,
    charsNoSpaces: [...text.replace(/\s/g, '')].length,
    words,
    sentences: text.split(/[.!?…]+/).filter((s) => /[\p{L}\p{N}]/u.test(s)).length,
    lines: text.split('\n').filter((l) => l.trim()).length,
    minutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
  };
}
