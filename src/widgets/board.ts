/** Quadrante della matrice di Eisenhower: 0 importante e urgente, 1 importante, 2 urgente, 3 nessuno dei due. Assente = non ancora smistata. */
export type Quadrant = 0 | 1 | 2 | 3;
export const QUADRANTS: Quadrant[] = [0, 1, 2, 3];
export interface Card { id: string; text: string; q?: Quadrant }
export type Columns = [Card[], Card[], Card[]];

/** Sposta una carta di colonna (−1 a sinistra, +1 a destra); ai bordi non fa nulla. */
export function moveCard(cols: Columns, id: string, dir: -1 | 1): Columns {
  const from = cols.findIndex((c) => c.some((x) => x.id === id));
  const to = from + dir;
  if (from < 0 || to < 0 || to > 2) return cols;
  const card = cols[from]!.find((x) => x.id === id)!;
  const next = cols.map((c) => c.filter((x) => x.id !== id)) as Columns;
  next[to] = [...next[to]!, card];
  return next;
}

/**
 * Mette la carta nella colonna `col`, in posizione `index` (contata sulla colonna senza la carta stessa): serve al
 * trascinamento, che sposta tra colonne e riordina nella stessa colonna.
 */
export function placeCard(cols: Columns, id: string, col: number, index: number): Columns {
  const card = cols.flat().find((x) => x.id === id);
  if (!card || col < 0 || col > 2) return cols;
  const next = cols.map((c) => c.filter((x) => x.id !== id)) as Columns;
  const at = Math.max(0, Math.min(index, next[col]!.length));
  next[col] = [...next[col]!.slice(0, at), card, ...next[col]!.slice(at)];
  return next;
}

/** Assegna (o toglie, con `undefined`) il quadrante di una carta. */
export const setQuadrant = (cols: Columns, id: string, q: Quadrant | undefined): Columns =>
  cols.map((c) => c.map((x) => (x.id === id ? (q === undefined ? { id: x.id, text: x.text } : { ...x, q }) : x))) as Columns;

/** Le carte ancora da fare (colonne "Da fare" e "In corso") divise per quadrante; quelle senza quadrante stanno a parte. */
export function matrix(cols: Columns): { unsorted: Card[]; quads: [Card[], Card[], Card[], Card[]] } {
  const open = [...cols[0], ...cols[1]];
  return {
    unsorted: open.filter((c) => c.q === undefined),
    quads: QUADRANTS.map((q) => open.filter((c) => c.q === q)) as [Card[], Card[], Card[], Card[]],
  };
}

/** Segna una carta come fatta (in fondo alla colonna "Fatto"). */
export const finishCard = (cols: Columns, id: string): Columns => placeCard(cols, id, 2, Infinity);
