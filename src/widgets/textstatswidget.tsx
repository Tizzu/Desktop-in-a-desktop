import { textStats } from './textstats';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface StatsState { text: string; /** Obiettivo in parole; 0 = nessuno. */ goal: number }

function TextStats({ state, onChange }: WidgetProps<StatsState>) {
  const t = useT();
  const s = textStats(state.text);
  const fraction = state.goal > 0 ? Math.min(1, s.words / state.goal) : 0;
  return (
    <div className="tstats">
      <textarea value={state.text} placeholder={t('Type or paste your text…')} aria-label={t('Text')} onChange={(e) => onChange({ ...state, text: e.target.value })} />
      <dl className="ts-grid">
        <div><dt>{t('Words')}</dt><dd>{s.words}</dd></div>
        <div><dt>{t('Characters')}</dt><dd>{s.chars}</dd></div>
        <div><dt>{t('No spaces')}</dt><dd>{s.charsNoSpaces}</dd></div>
        <div><dt>{t('Sentences')}</dt><dd>{s.sentences}</dd></div>
        <div><dt>{t('Lines')}</dt><dd>{s.lines}</dd></div>
        <div><dt>{t('Reading')}</dt><dd>{t('{n} min', { n: s.minutes })}</dd></div>
      </dl>
      <div className="ts-goal">
        <label>
          {t('Goal (words)')}
          <input type="number" min={0} max={1_000_000} value={state.goal || ''} placeholder="—" aria-label={t('Goal (words)')} onChange={(e) => onChange({ ...state, goal: Math.max(0, Math.min(1_000_000, Math.floor(Number(e.target.value)) || 0)) })} />
        </label>
        {state.goal > 0 && (
          <>
            <div className="timer-bar" role="progressbar" aria-label={t('Goal (words)')} aria-valuenow={Math.round(fraction * 100)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${fraction * 100}%` }} /></div>
            <small>{s.words >= state.goal ? t('Goal reached 🎉') : t('{n} words to go', { n: state.goal - s.words })}</small>
          </>
        )}
      </div>
    </div>
  );
}

registerWidget({
  type: 'textstats',
  label: 'Word counter',
  icon: '🔤',
  category: 'notes',
  defaultSize: { w: 320, h: 340 },
  initialState: () => ({ text: '', goal: 0 }),
  hasData: (s: StatsState) => s.text.trim() !== '',
  Component: TextStats,
});
