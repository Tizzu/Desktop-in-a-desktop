/** Voce con un livello di rientro facoltativo (assente = 0). Le sotto-voci sono le righe che seguono con rientro maggiore. */
export interface Nested { id: string; done: boolean; depth?: number }

/** Livello massimo di rientro (0, 1 e 2: tre livelli in tutto). */
export const MAX_DEPTH = 2;

const d = (i: Nested) => i.depth ?? 0;

/** Posizione subito dopo l'ultima sotto-voce della voce in `at` (la voce stessa se non ne ha). */
export function subtreeEnd(items: Nested[], at: number): number {
  let e = at + 1;
  while (e < items.length && d(items[e]!) > d(items[at]!)) e++;
  return e;
}

/** Livelli in più, sotto la voce, che la sua sotto-lista occupa (0 se non ha sotto-voci). */
function spread(items: Nested[], at: number, end: number): number {
  let m = 0;
  for (let i = at + 1; i < end; i++) m = Math.max(m, d(items[i]!) - d(items[at]!));
  return m;
}

/**
 * Rimette in regola i rientri: la prima voce sta a 0, nessuna va oltre quella sopra più uno o oltre il massimo.
 * Restituisce lo stesso array se è già a posto (anche per dati vecchi o rovinati).
 */
export function normalize<T extends Nested>(items: T[]): T[] {
  let changed = false;
  let prev = -1; // livello della voce sopra; -1 = nessuna, quindi la prima sta a 0
  const out = items.map((it) => {
    const raw = Number.isFinite(it.depth) ? Math.trunc(it.depth!) : 0;
    const want = Math.max(0, Math.min(raw, prev + 1, MAX_DEPTH));
    prev = want;
    if (want === it.depth || (want === 0 && it.depth === undefined)) return it;
    changed = true;
    return { ...it, depth: want || undefined };
  });
  return changed ? out : items;
}

/** Sposta di un livello (dir = 1 a destra, -1 a sinistra) la voce e le sue sotto-voci, se le regole lo permettono. */
export function indent<T extends Nested>(items: T[], id: string, dir: 1 | -1): T[] {
  const at = items.findIndex((i) => i.id === id);
  if (at < 0) return items;
  const end = subtreeEnd(items, at);
  const cur = d(items[at]!);
  if (dir > 0) {
    if (at === 0 || cur >= d(items[at - 1]!) + 1 || cur + 1 + spread(items, at, end) > MAX_DEPTH) return items;
  } else if (cur === 0) return items;
  return items.map((it, i) => (i >= at && i < end ? { ...it, depth: d(it) + dir || undefined } : it));
}

/** Scambia la voce (con le sue sotto-voci) con la voce vicina dello stesso livello, sopra o sotto. */
export function moveSibling<T extends Nested>(items: T[], id: string, dir: 1 | -1): T[] {
  const at = items.findIndex((i) => i.id === id);
  if (at < 0) return items;
  const end = subtreeEnd(items, at);
  const lvl = d(items[at]!);
  if (dir < 0) {
    let p = at - 1;
    while (p >= 0 && d(items[p]!) > lvl) p--;
    if (p < 0 || d(items[p]!) < lvl) return items;
    return [...items.slice(0, p), ...items.slice(at, end), ...items.slice(p, at), ...items.slice(end)];
  }
  if (end >= items.length || d(items[end]!) !== lvl) return items;
  const nEnd = subtreeEnd(items, end);
  return [...items.slice(0, at), ...items.slice(end, nEnd), ...items.slice(at, end), ...items.slice(nEnd)];
}

/**
 * Porta la voce (con le sue sotto-voci) davanti alla riga `index` della lista senza di lei (`items.length - blocco` = in fondo).
 * `wanted` è il rientro che si vorrebbe per la voce: viene stretto tra quello che le regole permettono in quel punto.
 */
export function moveTo<T extends Nested>(items: T[], id: string, index: number, wanted: number): T[] {
  const at = items.findIndex((i) => i.id === id);
  if (at < 0) return items;
  const end = subtreeEnd(items, at);
  const block = items.slice(at, end);
  const rest = [...items.slice(0, at), ...items.slice(end)];
  const idx = Math.max(0, Math.min(index, rest.length));
  // Non si può stare più in alto di chi segue (sarebbe rubargli il genitore) né più in basso di chi precede più uno.
  const lower = idx < rest.length ? d(rest[idx]!) : 0;
  const upper = idx === 0 ? 0 : Math.min(MAX_DEPTH - spread(items, at, end), d(rest[idx - 1]!) + 1);
  const level = Math.max(Math.min(lower, upper), Math.min(wanted, upper));
  const shift = level - d(items[at]!);
  const moved = block.map((it) => ({ ...it, depth: d(it) + shift || undefined }));
  return [...rest.slice(0, idx), ...moved, ...rest.slice(idx)];
}

/** Quante sotto-voci ha la voce. */
export function descendants(items: Nested[], id: string): number {
  const at = items.findIndex((i) => i.id === id);
  return at < 0 ? 0 : subtreeEnd(items, at) - at - 1;
}

/** Toglie la voce e tutta la sua sotto-lista. */
export function removeSubtree<T extends Nested>(items: T[], id: string): T[] {
  const at = items.findIndex((i) => i.id === id);
  return at < 0 ? items : [...items.slice(0, at), ...items.slice(subtreeEnd(items, at))];
}

/** Toglie le voci fatte il cui intero sotto-albero è fatto: una voce spuntata con sotto-voci da fare resta, con loro. */
export function removeDone<T extends Nested>(items: T[]): T[] {
  return items.filter((it, i) => !(it.done && items.slice(i, subtreeEnd(items, i)).every((x) => x.done)));
}
