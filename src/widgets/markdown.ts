export type Block =
  | { kind: 'heading'; level: number; text: string; line: number }
  | { kind: 'item'; text: string; checked?: boolean; /** Numero, se è un elenco numerato. */ num?: number; /** Livello di rientro (0 = nessuno). */ depth: number; line: number }
  | { kind: 'quote'; text: string; line: number }
  | { kind: 'code'; text: string; line: number }
  | { kind: 'rule'; line: number }
  | { kind: 'para'; text: string; line: number }
  | { kind: 'blank'; line: number };

/** Rientro massimo degli elenchi, e larghezza (in spazi) di un livello. */
export const MAX_DEPTH = 4;
const STEP = 2;

/** Larghezza in spazi del rientro iniziale di una riga (un tab vale un livello). */
function indentWidth(raw: string): number {
  const ws = /^[ \t]*/.exec(raw)![0];
  return ws.replace(/\t/g, ' '.repeat(STEP)).length;
}
const depthOf = (raw: string) => Math.min(MAX_DEPTH, Math.floor(indentWidth(raw) / STEP));

const FENCE = /^\s*```/;
const RULE = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;

/** Markdown minimale: titoli, elenchi (anche numerati), caselle spuntabili, citazioni, blocchi di codice, linee, paragrafi. */
export function parseBlocks(src: string): Block[] {
  const lines = src.split('\n');
  const out: Block[] = [];
  for (let line = 0; line < lines.length; line++) {
    const raw = lines[line]!;
    let m: RegExpExecArray | null;
    if (FENCE.test(raw)) {
      // Il blocco arriva fino alla riga di chiusura (o alla fine del testo, se manca).
      const body: string[] = [];
      const first = line;
      while (++line < lines.length && !FENCE.test(lines[line]!)) body.push(lines[line]!);
      out.push({ kind: 'code', text: body.join('\n'), line: first });
      continue;
    }
    if ((m = /^(#{1,3})\s+(.*)$/.exec(raw))) out.push({ kind: 'heading', level: m[1]!.length, text: m[2]!, line });
    else if (RULE.test(raw)) out.push({ kind: 'rule', line });
    else if ((m = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/.exec(raw))) out.push({ kind: 'item', checked: m[1] !== ' ', text: m[2]!, depth: depthOf(raw), line });
    else if ((m = /^\s*[-*]\s+(.*)$/.exec(raw))) out.push({ kind: 'item', text: m[1]!, depth: depthOf(raw), line });
    else if ((m = /^\s*(\d{1,4})\.\s+(.*)$/.exec(raw))) out.push({ kind: 'item', num: Number(m[1]), text: m[2]!, depth: depthOf(raw), line });
    else if ((m = /^\s*>\s?(.*)$/.exec(raw))) out.push({ kind: 'quote', text: m[1]!, line });
    else if (raw.trim() === '') out.push({ kind: 'blank', line });
    else out.push({ kind: 'para', text: raw, line });
  }
  return out;
}

export interface Inline { kind: 'text' | 'bold' | 'italic' | 'strike' | 'code' | 'link'; text: string; href?: string }

/** Solo indirizzi sicuri: niente "javascript:" e simili. */
export function safeHref(url: string): string | null {
  return /^(https?:\/\/|mailto:)/i.test(url.trim()) ? url.trim() : null;
}

export function parseInline(text: string): Inline[] {
  return text
    .split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((p): Inline => {
      const l = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(p);
      if (l) {
        const href = safeHref(l[2]!);
        // Con un indirizzo non ammesso resta il testo com'è scritto.
        return href ? { kind: 'link', text: l[1]!, href } : { kind: 'text', text: p };
      }
      if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return { kind: 'bold', text: p.slice(2, -2) };
      if (p.startsWith('~~') && p.endsWith('~~') && p.length > 4) return { kind: 'strike', text: p.slice(2, -2) };
      if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return { kind: 'code', text: p.slice(1, -1) };
      if (p.startsWith('*') && p.endsWith('*') && p.length > 2) return { kind: 'italic', text: p.slice(1, -1) };
      return { kind: 'text', text: p };
    });
}

/** Spunta/toglie la casella della riga indicata. */
export function toggleTask(src: string, line: number): string {
  const lines = src.split('\n');
  const l = lines[line];
  if (l === undefined) return src;
  lines[line] = l.replace(/\[( |x|X)\]/, (_, c: string) => (c === ' ' ? '[x]' : '[ ]'));
  return lines.join('\n');
}

// --- Modifica del testo dalla barra dei pulsanti: tutte funzioni pure, che restituiscono testo e nuova selezione ---

export interface Edit { text: string; start: number; end: number }

/**
 * Racchiude la selezione tra `marker` (es. "**"), oppure li toglie se ci sono già. Senza selezione inserisce la coppia
 * di marcatori con il cursore in mezzo.
 */
export function wrapSelection(text: string, start: number, end: number, marker: string): Edit {
  const m = marker.length;
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  // Con un marcatore di un solo carattere ("*"), un "**" attorno non conta: è un grassetto, non un corsivo.
  const alone = m > 1 || (before.at(-2) !== marker && after[1] !== marker);
  if (before.endsWith(marker) && after.startsWith(marker) && alone) {
    return { text: before.slice(0, -m) + sel + after.slice(m), start: start - m, end: end - m };
  }
  if (sel.length >= 2 * m && sel.startsWith(marker) && sel.endsWith(marker)) {
    return { text: before + sel.slice(m, -m) + after, start, end: end - 2 * m };
  }
  return { text: before + marker + sel + marker + after, start: start + m, end: end + m };
}

/** Le righe toccate dalla selezione (l'ultima non conta se la selezione finisce subito dopo un a capo). */
function touchedLines(text: string, start: number, end: number) {
  const lines = text.split('\n');
  const starts: number[] = [];
  let pos = 0;
  for (const l of lines) { starts.push(pos); pos += l.length + 1; }
  const first = Math.max(0, starts.findLastIndex((s) => s <= start));
  const last = Math.max(first, starts.findLastIndex((s) => s <= Math.max(start, end - (end > start && text[end - 1] === '\n' ? 1 : 0))));
  return { lines, starts, first, last };
}

export type LineKind = 'heading' | 'bullet' | 'task' | 'number' | 'quote';

const PREFIX = /^(#{1,3} |[-*] \[[ xX]\] |[-*] |\d{1,4}\. |> ?)/;

/**
 * Cambia l'inizio delle righe toccate dalla selezione. "heading" fa girare i livelli (niente → # → ## → ### → niente);
 * gli altri tipi mettono il prefisso, o lo tolgono se la prima riga lo ha già (l'elenco numerato numera 1., 2., 3.…).
 * Un prefisso diverso viene sostituito.
 */
export function setLinePrefix(text: string, start: number, end: number, kind: LineKind): Edit {
  const { lines, starts, first: firstLine, last: lastLine } = touchedLines(text, start, end);

  const cur = PREFIX.exec(lines[firstLine]!.replace(/^[ \t]*/, ''))?.[0] ?? '';
  const level = cur.startsWith('#') ? cur.length - 1 : 0;
  const same =
    kind === 'bullet' ? /^[-*] $/.test(cur)
    : kind === 'task' ? /^[-*] \[[ xX]\] $/.test(cur)
    : kind === 'number' ? /^\d+\. $/.test(cur)
    : kind === 'quote' ? /^> ?$/.test(cur)
    : false;
  const prefixFor = (n: number): string =>
    kind === 'heading' ? (level >= 3 ? '' : '#'.repeat(level + 1) + ' ')
    : same ? ''
    : kind === 'bullet' ? '- '
    : kind === 'task' ? '- [ ] '
    : kind === 'number' ? `${n + 1}. `
    : '> ';

  let delta = 0, firstDelta = 0;
  // Gli elenchi tengono il loro rientro; titoli e citazioni no (a capo riga non sarebbero più riconosciuti).
  const keepIndent = kind === 'bullet' || kind === 'task' || kind === 'number';
  for (let i = firstLine; i <= lastLine; i++) {
    const indent = /^[ \t]*/.exec(lines[i]!)![0];
    const rest = lines[i]!.slice(indent.length);
    const old = PREFIX.exec(rest)?.[0] ?? '';
    const keep = keepIndent ? indent : '';
    const target = prefixFor(i - firstLine);
    lines[i] = keep + target + rest.slice(old.length);
    const d = keep.length + target.length - indent.length - old.length;
    if (i === firstLine) firstDelta = d;
    delta += d;
  }
  return { text: lines.join('\n'), start: Math.max(starts[firstLine]!, start + firstDelta), end: end + delta };
}

/** Trasforma la selezione in un link "[testo](indirizzo)" e seleziona l'indirizzo, pronto da scrivere. */
export function insertLink(text: string, start: number, end: number): Edit {
  const sel = text.slice(start, end) || 'link';
  const url = 'https://';
  const out = text.slice(0, start) + `[${sel}](${url})` + text.slice(end);
  const urlStart = start + sel.length + 3;
  return { text: out, start: urlStart, end: urlStart + url.length };
}

/** Mette le righe toccate dalla selezione in un blocco di codice (```), o le libera se ci sono già dentro. */
export function toggleCodeBlock(text: string, start: number, end: number): Edit {
  const { lines, first, last } = touchedLines(text, start, end);
  if (first > 0 && last < lines.length - 1 && FENCE.test(lines[first - 1]!) && FENCE.test(lines[last + 1]!)) {
    const removed = lines[first - 1]!.length + 1;
    lines.splice(last + 1, 1);
    lines.splice(first - 1, 1);
    return { text: lines.join('\n'), start: start - removed, end: end - removed };
  }
  lines.splice(last + 1, 0, '```');
  lines.splice(first, 0, '```');
  return { text: lines.join('\n'), start: start + 4, end: end + 4 };
}

/** Inserisce una linea orizzontale (---) sotto la riga del cursore, con righe vuote attorno quando serve. */
export function insertRule(text: string, at: number): Edit {
  const eol = text.indexOf('\n', at);
  const lineEnd = eol === -1 ? text.length : eol;
  const insert = '\n\n---\n';
  const out = text.slice(0, lineEnd) + insert + text.slice(lineEnd);
  const cursor = lineEnd + insert.length;
  return { text: out, start: cursor, end: cursor };
}

const LIST_LINE = /^[ \t]*([-*]|\d{1,4}\.)\s/;

/**
 * Aumenta (dir = 1) o riduce (dir = -1) di un livello il rientro delle righe d'elenco toccate dalla selezione; le altre
 * righe non cambiano. Se non cambia niente (nessun elenco, già al massimo o già senza rientro) il testo resta identico.
 */
export function shiftIndent(text: string, start: number, end: number, dir: 1 | -1): Edit {
  const { lines, starts, first, last } = touchedLines(text, start, end);
  let delta = 0, firstDelta = 0;
  for (let i = first; i <= last; i++) {
    const l = lines[i]!;
    if (!LIST_LINE.test(l)) continue;
    let next = l;
    if (dir > 0) {
      if (depthOf(l) < MAX_DEPTH) next = ' '.repeat(STEP) + l;
    } else if (l.startsWith('\t')) next = l.slice(1);
    else next = l.replace(/^ {1,2}/, '');
    lines[i] = next;
    const d = next.length - l.length;
    if (i === first) firstDelta = d;
    delta += d;
  }
  if (delta === 0) return { text, start, end };
  return { text: lines.join('\n'), start: Math.max(starts[first]!, start + firstDelta), end: Math.max(starts[first]!, end + delta) };
}
