import { useEffect, useState } from 'react';
import { registerWidget, type WidgetProps } from './registry';
import { useT, useLocale } from '../core/i18n';
import { CLOCK_STYLES, HOUR_FORMATS, binaryGroups, bits, clockOpts, handAngles, twelveHour, type ClockOpts, type ClockStyle, type HourFormat } from './clockfaces';

/** Le 12 tacche grandi e le 60 piccole del quadrante (viewBox −100…100). */
const TICKS = Array.from({ length: 60 }, (_, i) => ({ i, big: i % 5 === 0 }));

function Face({ now, seconds }: { now: Date; seconds: boolean }) {
  const a = handAngles(now.getHours(), now.getMinutes(), now.getSeconds());
  return (
    <svg className="clock-face" viewBox="-100 -100 200 200" aria-hidden>
      <circle r="96" className="clock-rim" />
      {TICKS.map(({ i, big }) => (
        <line key={i} className={big ? 'clock-tick big' : 'clock-tick'} y1={big ? -84 : -88} y2={-92} transform={`rotate(${i * 6})`} />
      ))}
      <line className="clock-hand hour" y2={-48} data-hand="hour" transform={`rotate(${a.hour})`} />
      <line className="clock-hand minute" y2={-72} data-hand="minute" transform={`rotate(${a.minute})`} />
      {seconds && <line className="clock-hand second" y1={14} y2={-78} data-hand="second" transform={`rotate(${a.second})`} />}
      <circle r="4.5" className="clock-pin" />
    </svg>
  );
}

// Orologio binario come disegno in scala (unità del viewBox): i punti restano tondi a qualunque dimensione del widget.
const STEP = 20; // distanza tra due punti
const R = 8; // raggio di un punto
const GROUP_GAP = 14; // spazio in più tra ore, minuti e secondi
const BIN_H = 3 * STEP + 2 * R;
const PAD = 2; // margine del viewBox: il contorno dei cerchi (spesso) non va tagliato ai bordi

function Binary({ now, opts, twelve }: { now: Date; opts: ClockOpts; twelve: boolean }) {
  const groups = binaryGroups(now.getHours(), now.getMinutes(), now.getSeconds(), { seconds: opts.seconds, twelve });
  const cols: { x: number; digit: number; rows: number }[] = [];
  let x = R;
  groups.forEach((g, gi) => {
    g.forEach((c) => { cols.push({ x, ...c }); x += STEP; });
    if (gi < groups.length - 1) x += GROUP_GAP;
  });
  const width = x - STEP + R;
  return (
    <svg className="clock-bin" viewBox={`${-PAD} ${-PAD} ${width + 2 * PAD} ${BIN_H + 2 * PAD}`} aria-hidden>
      {cols.map((c, i) => (
        <g key={i} className="bin-col">
          {bits(c.digit, c.rows).map((on, ri) => (
            <circle key={ri} className={on ? 'bin-dot on' : 'bin-dot'} cx={c.x} cy={BIN_H - R - (c.rows - 1 - ri) * STEP} r={R} />
          ))}
        </g>
      ))}
    </svg>
  );
}

const STYLE_NAMES: Record<ClockStyle, string> = { digital: 'Digital', analog: 'Analog', both: 'Both', binary: 'Binary' };
const FORMAT_NAMES: Record<HourFormat, string> = { auto: 'Automatic', '24': '24-hour', '12': '12-hour' };

function Clock({ state, onChange }: WidgetProps) {
  const t = useT();
  const locale = useLocale();
  const opts = clockOpts(state);
  const [now, setNow] = useState(() => new Date());
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const set = (p: Partial<ClockOpts>) => onChange({ ...(state && typeof state === 'object' ? state : {}), ...p });

  if (editing) {
    return (
      <div className="clock-opts">
        <div className="clock-row">
          <select value={opts.style} aria-label={t('Style')} title={t('Style')} onChange={(e) => set({ style: e.target.value as ClockStyle })}>
            {CLOCK_STYLES.map((s) => <option key={s} value={s}>{t(STYLE_NAMES[s])}</option>)}
          </select>
          <select value={opts.format} aria-label={t('Time format')} title={t('Time format')} onChange={(e) => set({ format: e.target.value as HourFormat })}>
            {HOUR_FORMATS.map((f) => <option key={f} value={f}>{t(FORMAT_NAMES[f])}</option>)}
          </select>
        </div>
        <div className="clock-row">
          <label><input type="checkbox" checked={opts.seconds} onChange={(e) => set({ seconds: e.target.checked })} /> {t('Seconds')}</label>
          <label><input type="checkbox" checked={opts.date} onChange={(e) => set({ date: e.target.checked })} /> {t('Date')}</label>
          <button className="btn primary clock-done" onClick={() => setEditing(false)}>{t('Done')}</button>
        </div>
      </div>
    );
  }

  const twelve = twelveHour(opts.format, locale);
  const time = now.toLocaleTimeString(locale, {
    hour: 'numeric', minute: '2-digit', second: opts.seconds ? '2-digit' : undefined,
    // «auto»: com'era prima, decide la lingua
    ...(opts.format === 'auto' ? {} : { hour12: twelve }),
  });
  const date = opts.date ? now.toLocaleDateString(locale, { dateStyle: 'full' }) : '';
  const gear = (
    <button className="icon-btn clock-gear" aria-label={t('Clock settings')} title={t('Clock settings')} onClick={() => setEditing(true)}>⚙</button>
  );

  return (
    <div className="clock-box">
      <div className={`clock clock-${opts.style}`} role="timer" aria-label={`${time}${date ? `, ${date}` : ''}`}>
        {opts.style === 'digital' && (
          <>
            <div className="clock-time">{time}</div>
            {date && <div className="clock-date">{date}</div>}
          </>
        )}
        {opts.style === 'analog' && (
          <>
            <Face now={now} seconds={opts.seconds} />
            {date && <div className="clock-date">{date}</div>}
          </>
        )}
        {opts.style === 'both' && (
          <>
            <Face now={now} seconds={opts.seconds} />
            <div className="clock-text">
              <div className="clock-time">{time}</div>
              {date && <div className="clock-date">{date}</div>}
            </div>
          </>
        )}
        {opts.style === 'binary' && (
          <>
            <Binary now={now} opts={opts} twelve={twelve} />
            {date && <div className="clock-date">{date}</div>}
          </>
        )}
        {gear}
      </div>
    </div>
  );
}

registerWidget({
  type: 'clock',
  label: 'Clock',
  icon: '🕒',
  category: 'time',
  defaultSize: { w: 260, h: 120 },
  initialState: () => ({}),
  Component: Clock,
});
