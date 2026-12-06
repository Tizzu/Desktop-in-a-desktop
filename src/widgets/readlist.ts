/** Lista di lettura / da guardare: titolo, stato e voto. */
export type Status = 'todo' | 'doing' | 'done';
export const STATUSES: Status[] = ['todo', 'doing', 'done'];
export interface Item { id: string; title: string; status: Status; /** 0 = nessun voto */ rating: number }

export const MAX_ITEMS = 500;

export const nextStatus = (s: Status): Status => (s === 'todo' ? 'doing' : s === 'doing' ? 'done' : 'todo');

/** Cambia lo stato: i voti hanno senso solo per ciò che è finito, quindi si azzerano uscendone. */
export const advance = (it: Item): Item => {
  const status = nextStatus(it.status);
  return { ...it, status, rating: status === 'done' ? it.rating : 0 };
};

/** Un clic sulla stella `n` dà quel voto; sulla stessa stella di nuovo, lo toglie. */
export const rate = (it: Item, n: number): Item => ({ ...it, rating: it.rating === n ? 0 : Math.max(0, Math.min(5, Math.floor(n))) });

export const countByStatus = (items: Item[]): Record<Status, number> => ({
  todo: items.filter((i) => i.status === 'todo').length,
  doing: items.filter((i) => i.status === 'doing').length,
  done: items.filter((i) => i.status === 'done').length,
});

export const filterItems = (items: Item[], filter: Status | 'all'): Item[] => (filter === 'all' ? items : items.filter((i) => i.status === filter));
