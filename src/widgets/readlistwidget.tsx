import { useState } from 'react';
import { advance, countByStatus, filterItems, MAX_ITEMS, rate, STATUSES, type Item, type Status } from './readlist';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface ReadState { items: Item[]; filter?: Status | 'all' }

const LABELS: Record<Status, string> = { todo: 'Planned', doing: 'In progress', done: 'Finished' };

function ReadList({ state, onChange }: WidgetProps<ReadState>) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const filter = state.filter ?? 'all';
  const counts = countByStatus(state.items);
  const shown = filterItems(state.items, filter);
  const patch = (id: string, f: (i: Item) => Item) => onChange({ ...state, items: state.items.map((i) => (i.id === id ? f(i) : i)) });
  const add = () => {
    const title = draft.trim();
    if (!title || state.items.length >= MAX_ITEMS) return;
    onChange({ ...state, items: [{ id: crypto.randomUUID(), title, status: 'todo', rating: 0 }, ...state.items] });
    setDraft('');
  };
  return (
    <div className="readlist">
      <input className="todo-input" value={draft} placeholder={t('Add a book, film, series… and Enter')} aria-label={t('New title')} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
      <div className="cd-views" role="tablist">
        <button role="tab" aria-selected={filter === 'all'} className={`chip${filter === 'all' ? ' on' : ''}`} onClick={() => onChange({ ...state, filter: 'all' })}>{t('All')} {state.items.length}</button>
        {STATUSES.map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} className={`chip${filter === s ? ' on' : ''}`} onClick={() => onChange({ ...state, filter: s })}>{t(LABELS[s])} {counts[s]}</button>
        ))}
      </div>
      <ul className="rl-list">
        {shown.map((i) => (
          <li key={i.id} className={i.status === 'done' ? 'done' : ''}>
            <span className="rl-title">{i.title}</span>
            <button className={`chip rl-status ${i.status}`} title={t('Change status')} aria-label={t('{title}: {status}. Change status', { title: i.title, status: t(LABELS[i.status]) })} onClick={() => patch(i.id, advance)}>{t(LABELS[i.status])}</button>
            {i.status === 'done' && (
              <span className="rl-stars" role="group" aria-label={t('Rating')}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} className="icon-btn" aria-label={t('Rate {n} of 5', { n })} aria-pressed={i.rating >= n} onClick={() => patch(i.id, (x) => rate(x, n))}>{i.rating >= n ? '★' : '☆'}</button>
                ))}
              </span>
            )}
            <button className="icon-btn" aria-label={t('Delete {name}', { name: i.title })} onClick={() => onChange({ ...state, items: state.items.filter((x) => x.id !== i.id) })}>×</button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <div className="timer-note">{state.items.length === 0 ? t('Nothing here yet') : t('Nothing in this list')}</div>}
    </div>
  );
}

registerWidget({
  type: 'readlist',
  label: 'Reading list',
  icon: '📚',
  category: 'notes',
  defaultSize: { w: 300, h: 340 },
  initialState: () => ({ items: [], filter: 'all' }),
  hasData: (s: ReadState) => s.items.length > 0,
  Component: ReadList,
});
