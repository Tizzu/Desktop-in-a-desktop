import { useTick } from './timerCore';
import { convert, isWorkHour, pad, wallTime } from './zones';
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

const PRESETS: Record<string, string> = {
  'Europe/Rome': 'Rome',
  'Europe/London': 'London',
  'America/New_York': 'New York',
  'America/Los_Angeles': 'Los Angeles',
  'America/Sao_Paulo': 'São Paulo',
  'Africa/Cairo': 'Cairo',
  'Asia/Dubai': 'Dubai',
  'Asia/Kolkata': 'Mumbai',
  'Asia/Shanghai': 'Shanghai',
  'Asia/Tokyo': 'Tokyo',
  'Australia/Sydney': 'Sydney',
  'Pacific/Auckland': 'Auckland',
};

function WorldClock({ state, onChange }: WidgetProps<WorldState>) {
  const t = useT();
  const locale = useLocale();
  useTick(true, 1000);
  const now = new Date();
  const free = Object.keys(PRESETS).filter((z) => !state.zones.includes(z));
  const planner = state.planner === true;
  const from = state.planFrom && state.zones.includes(state.planFrom) ? state.planFrom : state.zones[0];
  const planAt = state.planAt ?? '15:00';
  const today = from ? wallTime(now.getTime(), from) : undefined;
  const planned = (z: string) => (planner && from && today ? convert(today, planAt, from, z) : null);
  return (
    <div className="world">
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
            {state.zones.map((z) => <option key={z} value={z}>{t(PRESETS[z] ?? z)}</option>)}
          </select>
        </div>
      )}
      <ul>
        {state.zones.map((z) => {
          const p = planned(z);
          return planner ? (
          <li key={z} className={p && isWorkHour(p.h) ? 'work' : ''}>
            <span>{t(PRESETS[z] ?? z)}</span>
            <span className="muted">{p && p.dayDiff !== 0 ? (p.dayDiff > 0 ? t('next day') : t('previous day')) : ''}</span>
            <strong>{p ? `${pad(p.h)}:${pad(p.mi)}` : '--:--'}</strong>
            <button className="icon-btn" aria-label={t('Remove {city}', { city: t(PRESETS[z] ?? z) })} onClick={() => onChange({ ...state, zones: state.zones.filter((x) => x !== z) })}>×</button>
          </li>
          ) : (
          <li key={z}>
            <span>{t(PRESETS[z] ?? z)}</span>
            <span className="muted">{now.toLocaleDateString(locale, { timeZone: z, weekday: 'short' })}</span>
            <strong>{now.toLocaleTimeString(locale, { timeZone: z, hour: '2-digit', minute: '2-digit' })}</strong>
            <button className="icon-btn" aria-label={t('Remove {city}', { city: t(PRESETS[z] ?? z) })} onClick={() => onChange({ ...state, zones: state.zones.filter((x) => x !== z) })}>×</button>
          </li>
          );
        })}
      </ul>
      {planner && <div className="timer-note world-hint">{t('Green: working hours (9–18)')}</div>}
      {free.length > 0 && (
        <select value="" aria-label={t('Add city')} onChange={(e) => e.target.value && onChange({ ...state, zones: [...state.zones, e.target.value] })}>
          <option value="">{t('+ Add city…')}</option>
          {free.map((z) => <option key={z} value={z}>{t(PRESETS[z]!)}</option>)}
        </select>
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
