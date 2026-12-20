import { describe, expect, it } from 'vitest';
import { descendants, indent, moveSibling, moveTo, normalize, removeDone, removeSubtree, subtreeEnd, type Nested } from './outline';

const mk = (spec: string): Nested[] =>
  spec.split(' ').map((s) => {
    const done = s.endsWith('!');
    const t = s.replace('!', '');
    return { id: t.replace(/^-+/, ''), done, depth: t.match(/^-*/)![0].length || undefined };
  });
const show = (items: Nested[]) => items.map((i) => '-'.repeat(i.depth ?? 0) + i.id + (i.done ? '!' : '')).join(' ');

describe('sotto-liste del to-do', () => {
  it('la sotto-lista è fatta dalle righe seguenti con rientro maggiore', () => {
    const l = mk('A -a1 --a2 -a3 B');
    expect(subtreeEnd(l, 0)).toBe(4);
    expect(subtreeEnd(l, 1)).toBe(3);
    expect(descendants(l, 'A')).toBe(3);
    expect(descendants(l, 'B')).toBe(0);
  });
  it('normalizza dati rovinati e lascia stare quelli a posto', () => {
    const ok = mk('A -a --b');
    expect(normalize(ok)).toBe(ok);
    const bad: Nested[] = [{ id: 'x', done: false, depth: 2 }, { id: 'y', done: false, depth: 5 }, { id: 'z', done: false, depth: -1 }, { id: 'w', done: false, depth: NaN }];
    expect(normalize(bad).map((i) => i.depth ?? 0)).toEqual([0, 1, 0, 0]);
  });

  it('indent: una voce può stare un livello sotto quella sopra, non di più, e porta con sé le sotto-voci', () => {
    expect(show(indent(mk('A B'), 'B', 1))).toBe('A -B');
    expect(show(indent(mk('A -B'), 'B', 1))).toBe('A -B'); // già sotto A: non può andare oltre
    expect(show(indent(mk('A'), 'A', 1))).toBe('A'); // la prima non rientra
    expect(show(indent(mk('A B -b'), 'B', 1))).toBe('A -B --b');
  });
  it('indent: non supera il livello massimo, contando le sotto-voci', () => {
    expect(show(indent(mk('A -B --C D -d'), 'D', 1))).toBe('A -B --C -D --d');
    expect(show(indent(mk('A -B D -d --e'), 'D', 1))).toBe('A -B D -d --e'); // con le sue sotto-voci finirebbe a 3
  });
  it('outdent: sposta a sinistra la voce con le sue sotto-voci, e non va sotto zero', () => {
    expect(show(indent(mk('A -B --b'), 'B', -1))).toBe('A B -b');
    expect(show(indent(mk('A'), 'A', -1))).toBe('A');
  });

  it('moveSibling: scambia con la voce vicina dello stesso livello, portando le sotto-voci', () => {
    expect(show(moveSibling(mk('A -a B -b'), 'B', -1))).toBe('B -b A -a');
    expect(show(moveSibling(mk('A -a B -b'), 'A', 1))).toBe('B -b A -a');
    expect(show(moveSibling(mk('A -a1 -a2'), 'a2', -1))).toBe('A -a2 -a1');
  });
  it('moveSibling: non esce dal genitore né dalla lista', () => {
    const l = mk('A -a1 B -b1');
    expect(moveSibling(l, 'A', -1)).toBe(l);
    expect(moveSibling(l, 'B', 1)).toBe(l);
    expect(moveSibling(l, 'a1', -1)).toBe(l); // primo figlio: non salta sopra A
    expect(moveSibling(l, 'a1', 1)).toBe(l); // ultimo figlio: non salta dentro B
  });

  it('moveTo: porta la voce e le sue sotto-voci in un altro punto', () => {
    // senza A (e -a) la lista è B C: davanti a C (indice 1)
    expect(show(moveTo(mk('A -a B C'), 'A', 1, 0))).toBe('B A -a C');
    expect(show(moveTo(mk('A B C'), 'C', 0, 0))).toBe('C A B');
    expect(show(moveTo(mk('A B C'), 'A', 2, 0))).toBe('B C A');
  });
  it('moveTo: il rientro voluto è stretto tra quello che il punto permette', () => {
    expect(show(moveTo(mk('A B C'), 'C', 2, 1))).toBe('A B -C'); // in fondo, sotto B
    expect(show(moveTo(mk('A B C'), 'C', 2, 2))).toBe('A B -C'); // non più di uno sotto la voce sopra
    expect(show(moveTo(mk('A B C'), 'C', 0, 1))).toBe('C A B'); // in cima sta a zero
    // tra A e il suo figlio non si può stare più in alto del figlio: diventa suo fratello
    expect(show(moveTo(mk('A -a X'), 'X', 1, 0))).toBe('A -X -a');
  });
  it('moveTo: la sotto-lista non supera il massimo', () => {
    expect(show(moveTo(mk('A -B --b C'), 'B', 3, 2))).toBe('A C -B --b');
  });

  it('removeSubtree toglie la voce e le sue sotto-voci', () => {
    expect(show(removeSubtree(mk('A -a --b B'), 'A'))).toBe('B');
    expect(show(removeSubtree(mk('A -a1 -a2'), 'a1'))).toBe('A -a2');
  });
  it('removeDone toglie una voce solo se è fatta tutta la sua sotto-lista', () => {
    expect(show(removeDone(mk('A! -a! B! -b C -c!')))).toBe('B! -b C');
    expect(show(removeDone(mk('A! -a! --x!')))).toBe('');
    expect(show(removeDone(mk('A -a!')))).toBe('A'); // la sotto-voce fatta di una voce da fare si toglie
  });
});
