import { describe, expect, it } from 'vitest';
import { uncheckAll } from './checklist';

describe('lista riutilizzabile', () => {
  it('toglie le spunte ma non tocca le voci legate a un Progresso', () => {
    const items = [{ id: 'a', done: true }, { id: 'b', done: false }, { id: 'c', done: true, progress: 'p' }];
    expect(uncheckAll(items)).toEqual([{ id: 'a', done: false }, { id: 'b', done: false }, { id: 'c', done: true, progress: 'p' }]);
  });
  it('non cambia le voci già senza spunta (stesso oggetto)', () => {
    const b = { id: 'b', done: false };
    expect(uncheckAll([b])[0]).toBe(b);
  });
});
