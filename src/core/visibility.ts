import type { CategoryId } from './types';

/** Il minimo che serve di un widget per decidere se mostrarlo. */
interface Tool { type: string; category: CategoryId }

/** Tool da mostrare nel cassetto e nella palette: tutti tranne quelli nascosti. */
export const visibleTools = <T extends Tool>(tools: T[], hidden: readonly string[]): T[] => {
  const off = new Set(hidden);
  return tools.filter((d) => !off.has(d.type));
};

/** Categoria da mostrare davvero: se non ha più tool visibili si torna a "Tutti". */
export const effectiveCategory = (category: CategoryId | 'all', visible: Tool[]): CategoryId | 'all' =>
  category !== 'all' && !visible.some((d) => d.category === category) ? 'all' : category;

/** Nasconde o mostra un tipo di widget (senza duplicati). */
export const setHidden = (hidden: readonly string[], type: string, hide: boolean): string[] =>
  hide ? (hidden.includes(type) ? [...hidden] : [...hidden, type]) : hidden.filter((x) => x !== type);

/** Nasconde o mostra in blocco i tipi indicati (una categoria intera). */
export const setManyHidden = (hidden: readonly string[], types: readonly string[], hide: boolean): string[] =>
  hide ? [...new Set([...hidden, ...types])] : hidden.filter((x) => !types.includes(x));
