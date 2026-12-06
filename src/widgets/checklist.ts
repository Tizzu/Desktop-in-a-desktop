/** Lista riutilizzabile: toglie tutte le spunte, per ricominciare (valigia, spesa, controlli…). Le voci legate a un Progresso seguono quello. */
export const uncheckAll = <T extends { done: boolean; progress?: string }>(items: T[]): T[] =>
  items.map((i) => (i.progress || !i.done ? i : { ...i, done: false }));
