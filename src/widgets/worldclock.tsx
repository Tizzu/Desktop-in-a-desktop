import { useState } from 'react';
import { useTick } from './timerCore';
import { CITIES as PRESETS, OFFSETS, convert, customId, isWorkHour, pad, parseCustom, view, wallTime } from './zones';
import { registerWidget, type WidgetProps } from './registry';
import { useT, useLocale } from '../core/i18n';

interface WorldState {
  zones: string[];
  /** Pianificatore: invece dell'ora di adesso, l'ora che sarà negli altri posti quando in uno è l'ora scelta. */
  planner?: boolean;
  /** Orario scelto ("15:00") e fuso da cui si parte (uno di `zones`). */
  planAt?: string;
  planFrom?: string;
}

const CUSTOM_OPTION = '__custom__';

/** Lo scarto dal UTC del computer, se è tra quelli che si possono scegliere (per proporlo come punto di partenza). */
const localOffset = () => {
  const m = -new Date().getTimezoneOffset();
  const o = `${m < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(m) / 60))}:${pad(Math.abs(m) % 60)}`;
  return OFFSETS.includes(o) ? o : '+00:00';
};

function WorldClock({ state, onChange }: WidgetProps<WorldState>) {
  const t = useT();
  const locale = useLocale();
  useTick(true, 1000);
  const now = new Date();
  const [custom, setCustom] = useState<{ name: string; offset: string } | null>(null);
  // Il nome mostrato: un posto scelto a mano ha il suo, gli altri si traducono.
  const nameOf = (z: string) => parseCustom(z)?.name ?? t(PRESETS[z] ?? z);
  const free = Object.keys(PRESETS).filter((z) => !state.zones.includes(z)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), locale));
  const addCustom = () => {
    const id = custom && customId(custom.name, custom.offset);
    if (!id) return;
    if (!state.zones.includes(id)) onChange({ ...state, zones: [...state.zones, id] });
    setCustom(null);
  };
  const clock = (z: string, opts: Intl.DateTimeFormatOptions, fn: 'toLocaleTimeString' | 'toLocaleDateString') => {
    const v = view(z);
    return new Date(now.getTime() + v.shift)[fn](locale, { ...opts, timeZone: v.tz });
  };
  const planner = state.planner === true;
  const from = state.planFrom && state.zones.includes(state.planFrom) ? state.planFrom : state.zones[0];
  const planAt = state.planAt ?? '15:00';
  const today = from ? wallTime(now.getTime(), from) : undefined;
  const planned = (z: string) => (planner && from && today ? convert(today, planAt, from, z) : null);
  return (
    <div className={`world${custom ? ' adding' : ''}`}>
      <div className="world-modes" role="tablist">
        <button role="tab" aria-selected={!planner} className={`chip${!planner ? ' on' : ''}`} onClick={() => onChange({ ...state, planner: false })}>{t('Now')}</button>
        <button role="tab" aria-selected={planner} className={`chip${planner ? ' on' : ''}`} onClick={() => onChange({ ...state, planner: true })}>{t('Meeting planner')}</button>
      </div>
      {planner && from && (
        <div className="world-plan">
          <span>{t('If it is')}</span>
          <input type="time" value={planAt} aria-label={t('Time')} onChange={(e) => onChange({ ...state, planAt: e.target.value })} />
          <span>{t('in')}</span>
          <select value={from} aria-label={t('City to start from')} onChange={(e) => onChange({ ...state, planFrom: e.target.value })}>
            {state.zones.map((z) => <option key={z} value={z}>{nameOf(z)}</option>)}
          </select>
        </div>
      )}
      <ul>
        {state.zones.map((z) => {
          const p = planned(z);
          return planner ? (
          <li key={z} className={p && isWorkHour(p.h) ? 'work' : ''}>
            <span title={parseCustom(z) ? `UTC${parseCustom(z)!.offset}` : undefined}>{nameOf(z)}</span>
            <span className="muted">{p && p.dayDiff !== 0 ? (p.dayDiff > 0 ? t('next day') : t('previous day')) : ''}</span>
            <strong>{p ? `${pad(p.h)}:${pad(p.mi)}` : '--:--'}</strong>
            <button className="icon-btn" aria-label={t('Remove {city}', { city: nameOf(z) })} onClick={() => onChange({ ...state, zones: state.zones.filter((x) => x !== z) })}>×</button>
          </li>
          ) : (
          <li key={z}>
            <span title={parseCustom(z) ? `UTC${parseCustom(z)!.offset}` : undefined}>{nameOf(z)}</span>
            <span className="muted">{clock(z, { weekday: 'short' }, 'toLocaleDateString')}</span>
            <strong>{clock(z, { hour: '2-digit', minute: '2-digit' }, 'toLocaleTimeString')}</strong>
            <button className="icon-btn" aria-label={t('Remove {city}', { city: nameOf(z) })} onClick={() => onChange({ ...state, zones: state.zones.filter((x) => x !== z) })}>×</button>
          </li>
          );
        })}
      </ul>
      {planner && <div className="timer-note world-hint"><span className="world-dot" aria-hidden>●</span> {t('Working hours (9–18)')}</div>}
      {!custom && <select
        value=""
        aria-label={t('Add city')}
        onChange={(e) => {
          if (e.target.value === CUSTOM_OPTION) setCustom({ name: '', offset: localOffset() });
          else if (e.target.value) onChange({ ...state, zones: [...state.zones, e.target.value] });
        }}
      >
        <option value="">{t('+ Add city…')}</option>
        {free.map((z) => <option key={z} value={z}>{nameOf(z)}</option>)}
        <option value={CUSTOM_OPTION}>{t('Custom…')}</option>
      </select>}
      {custom && (
        <form className="world-custom" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
          <input value={custom.name} maxLength={30} placeholder={t('City name')} aria-label={t('City name')} autoFocus onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
          <select value={custom.offset} aria-label={t('Offset from UTC')} onChange={(e) => setCustom({ ...custom, offset: e.target.value })}>
            {OFFSETS.map((o) => <option key={o} value={o}>UTC{o}</option>)}
          </select>
          <button className="btn primary" type="submit" disabled={!customId(custom.name, custom.offset)}>{t('Add')}</button>
          <button className="btn" type="button" onClick={() => setCustom(null)}>{t('Cancel')}</button>
          <small className="timer-note">{t('Fixed offset: it does not follow daylight saving time')}</small>
        </form>
      )}
    </div>
  );
}

registerWidget({
  type: 'worldclock',
  label: 'World clock',
  icon: '🌍',
  category: 'time',
  defaultSize: { w: 270, h: 230 },
  initialState: () => ({ zones: ['Europe/Rome', 'America/New_York', 'Asia/Tokyo'] }),
  Component: WorldClock,
});
