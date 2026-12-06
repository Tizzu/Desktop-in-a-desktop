import { describe, expect, it } from 'vitest';
import { effectiveCategory, setHidden, setManyHidden, visibleTools } from './visibility';
import { migrate } from './storage';

const tools = [
  { type: 'a', category: 'notes' as const },
  { type: 'b', category: 'notes' as const },
  { type: 'c', category: 'fun' as const },
];

describe('visibilità dei widget', () => {
  it('toglie dall’elenco i tipi nascosti', () => {
    expect(visibleTools(tools, ['b']).map((t) => t.type)).toEqual(['a', 'c']);
    expect(visibleTools(tools, [])).toHaveLength(3);
    expect(visibleTools(tools, ['x'])).toHaveLength(3); // un tipo che non esiste non fa danni
  });

  it('una categoria senza tool visibili ripiega su "Tutti"', () => {
    const v = visibleTools(tools, ['c']);
    expect(effectiveCategory('fun', v)).toBe('all');
    expect(effectiveCategory('notes', v)).toBe('notes');
    expect(effectiveCategory('all', v)).toBe('all');
  });

  it('nasconde e mostra senza duplicati', () => {
    expect(setHidden([], 'a', true)).toEqual(['a']);
    expect(setHidden(['a'], 'a', true)).toEqual(['a']);
    expect(setHidden(['a', 'b'], 'a', false)).toEqual(['b']);
    expect(setManyHidden(['a'], ['a', 'b'], true)).toEqual(['a', 'b']);
    expect(setManyHidden(['a', 'b', 'c'], ['a', 'b'], false)).toEqual(['c']);
  });

  it('i dati vecchi o rovinati non hanno nascosti; quelli validi si tengono una volta sola', () => {
    const base = { version: 4, activeWorkspaceId: 'w', workspaces: [{ id: 'w', name: 'x', order: 0, widgets: [] }] } as any;
    expect(migrate({ ...base, settings: {} }).settings.hiddenWidgets).toEqual([]);
    expect(migrate({ ...base, settings: { hiddenWidgets: 'postit' } }).settings.hiddenWidgets).toEqual([]);
    expect(migrate({ ...base, settings: { hiddenWidgets: ['postit', 3, 'postit', 'dice'] } }).settings.hiddenWidgets).toEqual(['postit', 'dice']);
  });
});
