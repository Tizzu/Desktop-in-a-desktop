import { useState } from 'react';
import { addSaved, formats, parseHex, textOn } from './colors';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface ColorState { color: string; saved: string[] }

/** Il contagocce del browser (Chromium): sceglie un colore da qualsiasi punto dello schermo. */
type EyeDropperCtor = new () => { open(): Promise<{ sRGBHex: string }> };
const eyeDropper = (): EyeDropperCtor | undefined => (typeof window === 'undefined' ? undefined : (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper);

function ColorPicker({ state, onChange }: WidgetProps<ColorState>) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState('');
  const f = formats(state.color);
  const Eye = eyeDropper();
  const pick = (color: string) => { setDraft(null); onChange({ ...state, color }); };
  const copy = (v: string) => { void navigator.clipboard?.writeText(v).then(() => { setCopied(v); setTimeout(() => setCopied(''), 1200); }).catch(() => {}); };
  return (
    <div className="cpick">
      <label className="cp-swatch" style={{ background: state.color, color: textOn(state.color) }}>
        <span>{t('Click to pick a colour')}</span>
        <input type="color" value={state.color} aria-label={t('Colour')} onChange={(e) => pick(e.target.value)} />
      </label>
      <div className="cp-tools">
        <input value={draft ?? state.color} aria-label={t('Hex code')} spellCheck={false} onChange={(e) => { setDraft(e.target.value); const p = parseHex(e.target.value); if (p) onChange({ ...state, color: p }); }} onBlur={() => setDraft(null)} />
        {Eye && <button className="chip" onClick={() => void new Eye().open().then((r) => { const p = parseHex(r.sRGBHex); if (p) pick(p); }).catch(() => {})}>{t('Pick from screen')}</button>}
        <button className="chip" onClick={() => onChange({ ...state, saved: addSaved(state.saved, state.color) })}>{t('Save')}</button>
      </div>
      {([['HEX', f.hex], ['RGB', f.rgb], ['HSL', f.hsl]] as const).map(([name, v]) => (
        <button key={name} className="cp-row" title={t('Click to copy')} aria-label={t('Copy {name}', { name })} onClick={() => copy(v)}>
          <span>{name}</span><code>{v}</code><small>{copied === v ? t('Copied!') : t('Copy')}</small>
        </button>
      ))}
      {state.saved.length > 0 && (
        <ul className="cp-saved" aria-label={t('Saved colours')}>
          {state.saved.map((c) => (
            <li key={c}>
              <button className="cp-dot" style={{ background: c }} aria-label={t('Use {color}', { color: c })} title={c} onClick={() => pick(c)} />
              <button className="icon-btn" aria-label={t('Remove {color}', { color: c })} onClick={() => onChange({ ...state, saved: state.saved.filter((x) => x !== c) })}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

registerWidget({
  type: 'colorpicker',
  label: 'Colour picker',
  icon: '🌈',
  category: 'media',
  defaultSize: { w: 260, h: 320 },
  initialState: () => ({ color: '#e8a33d', saved: [] }),
  Component: ColorPicker,
});
