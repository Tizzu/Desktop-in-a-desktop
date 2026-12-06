import { useState } from 'react';
import { dayKey } from './dates';
import { chartPoints, CHART_POINTS, fmtValue, removeEntry, summary, upsertEntry, type Entry } from './tracker';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface TrackerState { name: string; unit: string; entries: Entry[] }

const W = 220, H = 80;

function Tracker({ state, onChange }: WidgetProps<TrackerState>) {
  const t = useT();
  const [value, setValue] = useState('');
  const [day, setDay] = useState(''); // vuoto = oggi (resta oggi anche passando la mezzanotte)
  const when = day || dayKey();
  const s = summary(state.entries);
  const recent = state.entries.slice(-CHART_POINTS);
  const pts = chartPoints(recent.map((e) => e.value), W, H);
  const unit = state.unit ? ` ${state.unit}` : '';

  const add = () => {
    const n = Number(value.trim().replace(',', '.'));
    if (value.trim() === '' || !Number.isFinite(n)) return;
    onChange({ ...state, entries: upsertEntry(state.entries, when, n) });
    setValue('');
  };

  return (
    <div className="tracker">
      <div className="tr-names">
        <input className="counter-label" value={state.name} placeholder={t('What do you track? (Weight…)')} aria-label={t('Name')} onChange={(e) => onChange({ ...state, name: e.target.value })} />
        <input className="tr-unit" value={state.unit} placeholder={t('unit')} aria-label={t('Unit')} onChange={(e) => onChange({ ...state, unit: e.target.value })} />
      </div>
      {s ? (
        <>
          <div className="tr-last">{fmtValue(s.last)}<small>{unit}</small></div>
          {state.entries.length > 1 && (
            <div className="timer-note tr-change">{t('{change} since the first entry', { change: `${s.change > 0 ? '+' : ''}${fmtValue(s.change)}${unit}` })} · {t('min {min} · max {max}', { min: fmtValue(s.min), max: fmtValue(s.max) })}</div>
          )}
          <svg className="tr-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('Chart of the last {n} entries', { n: recent.length })}>
            {pts.length > 1 && <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
            {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === pts.length - 1 ? 4 : 2.5} fill="var(--accent)" />)}
          </svg>
        </>
      ) : (
        <div className="timer-note">{t('No entries yet')}</div>
      )}
      <div className="tr-add">
        <input type="date" value={when} aria-label={t('Date')} onChange={(e) => setDay(e.target.value)} />
        <input className="tr-value" inputMode="decimal" value={value} placeholder={t('Value')} aria-label={t('Value')} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="chip" onClick={add}>{t('Add')}</button>
      </div>
      <ul className="tr-list">
        {[...state.entries].reverse().slice(0, 5).map((e) => (
          <li key={e.day}>
            <span>{e.day}</span><b>{fmtValue(e.value)}{unit}</b>
            <button className="icon-btn" aria-label={t('Delete the entry of {day}', { day: e.day })} onClick={() => onChange({ ...state, entries: removeEntry(state.entries, e.day) })}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

registerWidget({
  type: 'tracker',
  label: 'Value tracker',
  icon: '⚖️',
  category: 'numbers',
  defaultSize: { w: 280, h: 400 },
  initialState: () => ({ name: '', unit: '', entries: [] }),
  hasData: (s: TrackerState) => s.entries.length > 0,
  Component: Tracker,
});
