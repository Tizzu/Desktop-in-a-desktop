import { useEffect, useMemo, useRef, useState } from 'react';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';
import { useConfirm } from '../components/Confirm';
import { uncheckAll } from './checklist';
import { descendants, indent, moveSibling, moveTo, normalize, removeDone, removeSubtree, subtreeEnd } from './outline';

interface Item { id: string; text: string; done: boolean; /** id del widget Progresso collegato */ progress?: string; /** Livello di rientro (assente = 0): le sotto-voci seguono la voce con rientro maggiore. */ depth?: number }
interface TodoState { items: Item[]; /** Lista riutilizzabile: le voci fatte non si tolgono, si tolgono le spunte per ricominciare. */ reusable?: boolean }

function Todo({ state, onChange, linkTask }: WidgetProps<TodoState>) {
  const t = useT();
  const ask = useConfirm();
  const [draft, setDraft] = useState('');
  // I rientri si mostrano sempre in regola, anche se i dati salvati non lo fossero.
  const items = useMemo(() => normalize(state.items), [state.items]);
  const left = items.filter((i) => !i.done).length;
  const rows = useRef(new Map<string, HTMLLIElement>());
  const refocus = useRef<string | null>(null);
  const grab = useRef({ x: 0, level: 0 });
  const [drag, setDrag] = useState<{ id: string; index: number; wanted: number } | null>(null);

  // Dopo uno spostamento da tastiera il pulsante cambia posto nella lista: il focus va rimesso su di lui.
  useEffect(() => {
    if (!refocus.current) return;
    rows.current.get(refocus.current)?.querySelector<HTMLElement>('.todo-handle')?.focus();
    refocus.current = null;
  });

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange({ ...state, items: [...items, { id: crypto.randomUUID(), text, done: false }] });
    setDraft('');
  };
  const patch = (id: string, p: Partial<Item>) =>
    onChange({ ...state, items: items.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const commit = (next: Item[], focusId?: string) => {
    if (next === items) return;
    refocus.current = focusId ?? null;
    onChange({ ...state, items: next });
  };
  const remove = async (i: Item) => {
    const n = descendants(items, i.id);
    if (n > 0 && !(await ask(t('Delete this item and its {n} sub-items?', { n }), { danger: true, confirm: t('Delete') }))) return;
    commit(removeSubtree(items, i.id));
  };

  // Trascinamento dalla maniglia: in verticale cambia il posto, in orizzontale il rientro (come negli elenchi a struttura).
  const hover = (y: number, id: string) => {
    const at = items.findIndex((i) => i.id === id);
    const gone = new Set(items.slice(at, subtreeEnd(items, at)).map((i) => i.id));
    return items.filter((i) => {
      if (gone.has(i.id)) return false;
      const r = rows.current.get(i.id)?.getBoundingClientRect();
      return r ? r.top + r.height / 2 < y : false;
    }).length;
  };
  const dropped = drag ? moveTo(items, drag.id, drag.index, drag.wanted) : null;
  const dragIds = useMemo(() => {
    if (!drag) return new Set<string>();
    const at = items.findIndex((i) => i.id === drag.id);
    return new Set(items.slice(at, subtreeEnd(items, at)).map((i) => i.id));
  }, [drag?.id, items]); // eslint-disable-line react-hooks/exhaustive-deps
  const rest = drag ? items.filter((i) => !dragIds.has(i.id)) : items;
  const dropLevel = dropped && drag ? (dropped.find((i) => i.id === drag.id)?.depth ?? 0) : 0;

  return (
    <div className="todo">
      <input
        className="todo-input"
        value={draft}
        placeholder={t('Add and press Enter…')}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      <ul className="todo-list">
        {items.map((i) => (
          <li
            key={i.id}
            ref={(el) => { if (el) rows.current.set(i.id, el); else rows.current.delete(i.id); }}
            className={[i.done ? 'done' : '', dragIds.has(i.id) ? 'dragging' : '', drag && rest[drag.index]?.id === i.id ? 'drop-before' : '', drag && drag.index >= rest.length && rest.at(-1)?.id === i.id ? 'drop-end' : ''].filter(Boolean).join(' ')}
            style={{ paddingLeft: (i.depth ?? 0) * 18, ['--drop-level' as string]: dropLevel }}
          >
            <button
              className="icon-btn todo-handle"
              aria-label={t('Move {text}', { text: i.text })}
              title={t('Drag to move or indent. With the keyboard: up and down move, left and right indent')}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                grab.current = { x: e.clientX, level: i.depth ?? 0 };
                setDrag({ id: i.id, index: hover(e.clientY, i.id), wanted: i.depth ?? 0 });
              }}
              onPointerMove={(e) => {
                if (drag?.id !== i.id) return;
                setDrag({ id: i.id, index: hover(e.clientY, i.id), wanted: grab.current.level + Math.round((e.clientX - grab.current.x) / 18) });
              }}
              onPointerUp={() => { if (drag?.id === i.id && dropped && dropped.some((x, k) => x.id !== items[k]!.id || (x.depth ?? 0) !== (items[k]!.depth ?? 0))) commit(dropped, i.id); setDrag(null); }}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(e) => {
                const key = e.key;
                if (key === 'ArrowUp' || key === 'ArrowDown') commit(moveSibling(items, i.id, key === 'ArrowUp' ? -1 : 1), i.id);
                else if (key === 'ArrowRight' || key === 'ArrowLeft') commit(indent(items, i.id, key === 'ArrowRight' ? 1 : -1), i.id);
                else return;
                e.preventDefault();
              }}
            >⋮⋮</button>
            <input type="checkbox" checked={i.done} disabled={!!i.progress} title={i.progress ? t('Follows its progress widget') : undefined} onChange={(e) => patch(i.id, { done: e.target.checked })} />
            <span>{i.text}</span>
            {i.progress ? (
              <span className="todo-linked" role="img" aria-label={t('Linked to a progress widget')} title={t('Linked to a progress widget')}>📈</span>
            ) : linkTask && (
              <button
                className="icon-btn todo-link-btn"
                aria-label={t('Track {text} with a progress widget', { text: i.text })}
                title={t('Track with a progress widget')}
                onClick={async () => { if (await ask(t('Open a progress widget beside this list and link it to this task?'), { confirm: t('Open') })) linkTask(i.id, i.text); }}
              >📈</button>
            )}
            <button className="icon-btn" aria-label={t('Delete')} onClick={() => remove(i)}>×</button>
          </li>
        ))}
      </ul>
      <footer className="todo-foot">
        <span>{items.length === 0 ? t('Nothing to do 🎉') : left === 0 && state.reusable ? t('All done 🎉') : t('{n} to do', { n: left })}</span>
        <span className="todo-actions">
          <button className={`chip${state.reusable ? ' on' : ''}`} aria-pressed={!!state.reusable} title={t('Reusable list: untick everything to start over, instead of removing what is done')} onClick={() => onChange({ ...state, reusable: !state.reusable })}>{t('Reusable')}</button>
          {state.reusable ? (
            <button className="chip" disabled={!items.some((i) => i.done && !i.progress)} onClick={() => onChange({ ...state, items: uncheckAll(items) })}>{t('Untick all')}</button>
          ) : (
            removeDone(items).length < items.length && <button className="chip" title={t('Items with something left to do under them stay')} onClick={() => commit(removeDone(items))}>{t('Remove done')}</button>
          )}
        </span>
      </footer>
    </div>
  );
}

registerWidget({
  type: 'todo',
  label: 'To do',
  icon: '✅',
  category: 'notes',
  defaultSize: { w: 260, h: 320 },
  initialState: () => ({ items: [] }),
  Component: Todo,
});
