import { describe, expect, it } from 'vitest';
import { finishCard, matrix, moveCard, placeCard, setQuadrant, type Columns } from './board';

const cols = (): Columns => [[{ id: 'a', text: 'A' }, { id: 'b', text: 'B', q: 1 }], [{ id: 'c', text: 'C', q: 0 }], [{ id: 'd', text: 'D', q: 3 }]];

describe('matrice di Eisenhower sulla lavagna', () => {
  it('divide le carte da fare per quadrante e tiene a parte quelle non smistate', () => {
    const m = matrix(cols());
    expect(m.unsorted.map((c) => c.id)).toEqual(['a']);
    expect(m.quads.map((q) => q.map((c) => c.id))).toEqual([['c'], ['b'], [], []]); // la carta già fatta (d) non compare
  });

  it('assegna e toglie il quadrante senza toccare il resto', () => {
    const next = setQuadrant(cols(), 'a', 2);
    expect(next[0][0]).toEqual({ id: 'a', text: 'A', q: 2 });
    expect(next[0][1]).toEqual(cols()[0][1]);
    expect(setQuadrant(next, 'a', undefined)[0][0]).toEqual({ id: 'a', text: 'A' });
    expect(Object.keys(setQuadrant(next, 'a', undefined)[0][0]!)).toEqual(['id', 'text']);
  });

  it('il quadrante resta quando la carta cambia colonna o posizione', () => {
    expect(moveCard(cols(), 'b', 1)[1].find((c) => c.id === 'b')?.q).toBe(1);
    expect(placeCard(cols(), 'c', 0, 0)[0][0]).toEqual({ id: 'c', text: 'C', q: 0 });
  });

  it('"fatto" manda la carta in fondo alla colonna Fatto e la toglie dalla matrice', () => {
    const next = finishCard(cols(), 'b');
    expect(next[2].map((c) => c.id)).toEqual(['d', 'b']);
    expect(matrix(next).quads[1]).toEqual([]);
  });
});
