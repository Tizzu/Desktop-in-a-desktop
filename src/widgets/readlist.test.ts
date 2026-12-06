import { describe, expect, it } from 'vitest';
import { advance, countByStatus, filterItems, nextStatus, rate, type Item } from './readlist';

const it1 = (o: Partial<Item> = {}): Item => ({ id: 'a', title: 'Dune', status: 'todo', rating: 0, ...o });

describe('lista di lettura', () => {
  it('lo stato gira: da fare, in corso, finito, e di nuovo da fare', () => {
    expect([nextStatus('todo'), nextStatus('doing'), nextStatus('done')]).toEqual(['doing', 'done', 'todo']);
  });

  it('il voto si azzera quando si esce da "finito"', () => {
    expect(advance(it1({ status: 'doing' })).status).toBe('done');
    expect(advance(it1({ status: 'done', rating: 4 }))).toMatchObject({ status: 'todo', rating: 0 });
  });

  it('un clic sulla stella dà il voto, sulla stessa di nuovo lo toglie', () => {
    expect(rate(it1(), 3).rating).toBe(3);
    expect(rate(it1({ rating: 3 }), 3).rating).toBe(0);
    expect(rate(it1({ rating: 3 }), 5).rating).toBe(5);
    expect(rate(it1(), 9).rating).toBe(5);
  });

  it('conta e filtra per stato', () => {
    const list = [it1({ id: '1' }), it1({ id: '2', status: 'done' }), it1({ id: '3', status: 'done' })];
    expect(countByStatus(list)).toEqual({ todo: 1, doing: 0, done: 2 });
    expect(filterItems(list, 'done').map((i) => i.id)).toEqual(['2', '3']);
    expect(filterItems(list, 'all')).toHaveLength(3);
  });
});
