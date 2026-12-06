import { useEffect, useState } from 'react';
import { entropyBits, lorem, makePassword, MAX_LENGTH, MAX_WORDS, MIN_LENGTH } from './generator';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

type Mode = 'password' | 'uuid' | 'lorem';
interface GenState { mode: Mode; length: number; lower: boolean; upper: boolean; digits: boolean; symbols: boolean; words: number }

const MODES: { id: Mode; label: string }[] = [{ id: 'password', label: 'Password' }, { id: 'uuid', label: 'UUID' }, { id: 'lorem', label: 'Lorem ipsum' }];

function Generator({ state, onChange }: WidgetProps<GenState>) {
  const t = useT();
  const [out, setOut] = useState('');
  const [copied, setCopied] = useState(false);
  const make = () => (state.mode === 'uuid' ? crypto.randomUUID() : state.mode === 'lorem' ? lorem(state.words) : makePassword(state));
  // Si rigenera da solo quando cambia qualcosa (modo, lunghezza, gruppi…): niente clic in più.
  useEffect(() => { setOut(make()); setCopied(false); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const copy = () => { void navigator.clipboard?.writeText(out).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1200); }).catch(() => {}); };
  const bits = entropyBits(state);
  const strength = bits < 40 ? 'Weak' : bits < 60 ? 'Fair' : bits < 80 ? 'Good' : 'Strong';
  const set = (p: Partial<GenState>) => onChange({ ...state, ...p });

  return (
    <div className="gen">
      <div className="cd-views" role="tablist">
        {MODES.map((m) => <button key={m.id} role="tab" aria-selected={state.mode === m.id} className={`chip${state.mode === m.id ? ' on' : ''}`} onClick={() => set({ mode: m.id })}>{t(m.label)}</button>)}
      </div>
      <output className="gen-out" aria-live="polite">{out}</output>
      <div className="gen-actions">
        <button className="chip" onClick={() => { setOut(make()); setCopied(false); }}>{t('Generate again')}</button>
        <button className="chip" onClick={copy}>{copied ? t('Copied!') : t('Copy')}</button>
      </div>
      {state.mode === 'password' && (
        <div className="gen-opts">
          <label className="gen-len">
            {t('Length')}
            <input type="range" min={MIN_LENGTH} max={MAX_LENGTH} value={state.length} aria-label={t('Length')} onChange={(e) => set({ length: Number(e.target.value) })} />
            <output>{state.length}</output>
          </label>
          <div className="gen-checks">
            {([['lower', 'abc'], ['upper', 'ABC'], ['digits', '123'], ['symbols', '#$%']] as const).map(([k, label]) => (
              <label key={k} className="set-check"><input type="checkbox" checked={state[k]} onChange={(e) => set({ [k]: e.target.checked })} />{label}</label>
            ))}
          </div>
          <div className="timer-note">{t(strength)} · {t('{n} bits', { n: bits })}</div>
        </div>
      )}
      {state.mode === 'lorem' && (
        <label className="gen-len">
          {t('Words')}
          <input type="number" min={1} max={MAX_WORDS} value={state.words} aria-label={t('Words')} onChange={(e) => set({ words: Math.max(1, Math.min(MAX_WORDS, Math.floor(Number(e.target.value)) || 1)) })} />
        </label>
      )}
    </div>
  );
}

registerWidget({
  type: 'generator',
  label: 'Generator',
  icon: '🔐',
  category: 'numbers',
  defaultSize: { w: 300, h: 300 },
  initialState: () => ({ mode: 'password', length: 16, lower: true, upper: true, digits: true, symbols: true, words: 30 }),
  Component: Generator,
});
