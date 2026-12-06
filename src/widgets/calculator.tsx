import type { KeyboardEvent } from 'react';
import { initialCalc, press, type CalcState } from './calc';
import { BASES, initialProg, inBase, pressProg, validDigit, type ProgState } from './progcalc';
import { discount, num, percentOf, ratio, tip } from './percent';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

type Mode = 'basic' | 'scientific' | 'programmer' | 'percent';
type PctTool = 'of' | 'ratio' | 'discount' | 'tip';
interface PctState { tool: PctTool; a: string; b: string; people: string }
/** Lo stato della calcolatrice normale più quello delle altre modalità (ognuna ricorda il suo conto). */
type CalcWidgetState = CalcState & { mode?: Mode; prog?: ProgState; pct?: PctState };

const KEYS = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '⌫', '0', '.', '='];
const SCI_KEYS = ['sin', 'cos', 'tan', '^', '√', 'x²', '1/x', 'n!', 'ln', 'log', 'π', 'e'];
const PROG_KEYS = ['AND', 'OR', 'XOR', 'NOT', '<<', '>>', 'AC', '⌫', 'A', 'B', 'C', '÷', 'D', 'E', 'F', '×', '7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '±', '0', '='];
const KEYBOARD: Record<string, string> = { '-': '−', '*': '×', '/': '÷', Enter: '=', Backspace: '⌫', Escape: 'C', ',': '.' };
const PROG_KEYBOARD: Record<string, string> = { '-': '−', '*': '×', '/': '÷', Enter: '=', Backspace: '⌫', Escape: 'AC', '&': 'AND', '|': 'OR', '^': 'XOR', '~': 'NOT', '±': '±' };
const MODES: { id: Mode; label: string }[] = [{ id: 'basic', label: 'Basic' }, { id: 'scientific', label: 'Scientific' }, { id: 'programmer', label: 'Programmer' }, { id: 'percent', label: 'Percent & tip' }];
const PCT_TOOLS: { id: PctTool; label: string }[] = [{ id: 'tip', label: 'Tip and split' }, { id: 'discount', label: 'Discount' }, { id: 'of', label: 'X% of a number' }, { id: 'ratio', label: 'What percent' }];

const opClass = (k: string) => (/^[÷×−+=^]$/.test(k) ? 'op' : k === 'C' || k === 'AC' || k === '⌫' ? 'fn' : /^(AND|OR|XOR|NOT|<<|>>)$/.test(k) ? 'bit' : SCI_KEYS.includes(k) ? 'sci' : '');

function Programmer({ prog, set }: { prog: ProgState; set: (p: ProgState) => void }) {
  const t = useT();
  const onKey = (e: KeyboardEvent) => {
    const key = PROG_KEYBOARD[e.key] ?? e.key.toUpperCase();
    if (PROG_KEYS.includes(key) && (!/^[0-9A-F]$/.test(key) || validDigit(key, prog.base))) {
      e.preventDefault();
      set(pressProg(prog, key));
    }
  };
  return (
    <div className="calc-body" tabIndex={0} onKeyDown={onKey}>
      <div className="calc-display" aria-live="polite">{prog.display}</div>
      <div className="calc-bases" role="group" aria-label={t('Number base')}>
        {BASES.map(({ base, label }) => (
          <button key={label} aria-pressed={prog.base === base} className={prog.base === base ? 'on' : ''} onClick={() => set(pressProg(prog, label))}>
            <span>{label}</span><code>{prog.display === 'Error' ? '' : inBase(prog, base)}</code>
          </button>
        ))}
      </div>
      <div className="calc-keys">
        {PROG_KEYS.map((k) => (
          <button key={k} className={`${opClass(k)}${k === '0' || k === '=' ? ' wide' : ''}`} disabled={/^[0-9A-F]$/.test(k) && !validDigit(k, prog.base)} onClick={() => set(pressProg(prog, k))}>{k}</button>
        ))}
      </div>
    </div>
  );
}

function Percent({ pct, set }: { pct: PctState; set: (p: PctState) => void }) {
  const t = useT();
  const a = num(pct.a), b = num(pct.b), people = num(pct.people);
  const ok = Number.isFinite(a) && Number.isFinite(b);
  const money = (n: number) => n.toFixed(2);
  const field = (key: 'a' | 'b' | 'people', label: string) => (
    <label>{label}<input inputMode="decimal" value={pct[key]} aria-label={label} onChange={(e) => set({ ...pct, [key]: e.target.value })} /></label>
  );
  let result: { label: string; value: string }[] = [];
  if (pct.tool === 'of' && ok) result = [{ label: t('Result'), value: String(percentOf(a, b)) }];
  if (pct.tool === 'ratio' && ok) { const r = ratio(a, b); result = [{ label: t('Result'), value: r === null ? '—' : `${r}%` }]; }
  if (pct.tool === 'discount' && ok) { const d = discount(a, b); result = [{ label: t('You pay'), value: money(d.final) }, { label: t('You save'), value: money(d.saved) }]; }
  if (pct.tool === 'tip' && ok) {
    const r = tip(a, b, Number.isFinite(people) ? people : 1);
    result = [{ label: t('Tip'), value: money(r.tip) }, { label: t('Total'), value: money(r.total) }, { label: t('Each'), value: money(r.perPerson) }];
  }
  return (
    <div className="calc-pct">
      <select value={pct.tool} aria-label={t('What to work out')} onChange={(e) => set({ ...pct, tool: e.target.value as PctTool })}>
        {PCT_TOOLS.map((x) => <option key={x.id} value={x.id}>{t(x.label)}</option>)}
      </select>
      {pct.tool === 'of' && <>{field('a', t('Percent (%)'))}{field('b', t('Of'))}</>}
      {pct.tool === 'ratio' && <>{field('a', t('Part'))}{field('b', t('Whole'))}</>}
      {pct.tool === 'discount' && <>{field('a', t('Price'))}{field('b', t('Discount (%)'))}</>}
      {pct.tool === 'tip' && <>{field('a', t('Bill'))}{field('b', t('Tip (%)'))}{field('people', t('People'))}</>}
      <dl className="pct-result" aria-live="polite">
        {result.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
      </dl>
    </div>
  );
}

function Calculator({ state, onChange }: WidgetProps<CalcWidgetState>) {
  const t = useT();
  const mode = state.mode ?? 'basic';
  const sci = mode === 'scientific';
  const press1 = (key: string) => onChange({ ...state, ...press(state, key) });
  const onKey = (e: KeyboardEvent) => {
    const key = KEYBOARD[e.key] ?? e.key;
    if (KEYS.includes(key) || (sci && (key === '^' || key === '!'))) {
      e.preventDefault();
      press1(key === '!' ? 'n!' : key);
    }
  };
  return (
    <div className="calc">
      <div className="calc-modes">
        <select value={mode} aria-label={t('Mode')} onChange={(e) => onChange({ ...state, mode: e.target.value as Mode })}>
          {MODES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}
        </select>
        {sci && (
          <button className="chip" aria-label={t('Angle unit')} title={t('Angle unit')} onClick={() => onChange({ ...state, angle: state.angle === 'rad' ? 'deg' : 'rad' })}>{state.angle === 'rad' ? 'RAD' : 'DEG'}</button>
        )}
      </div>
      {(mode === 'basic' || sci) && (
        <div className="calc-body" tabIndex={0} onKeyDown={onKey}>
          <div className="calc-display" aria-live="polite">{state.display}</div>
          <div className="calc-keys">
            {(sci ? [...SCI_KEYS, ...KEYS] : KEYS).map((k) => (
              <button key={k} className={opClass(k)} onClick={() => press1(k)}>{k}</button>
            ))}
          </div>
        </div>
      )}
      {mode === 'programmer' && <Programmer prog={state.prog ?? initialProg()} set={(prog) => onChange({ ...state, prog })} />}
      {mode === 'percent' && <Percent pct={state.pct ?? { tool: 'tip', a: '', b: '10', people: '1' }} set={(pct) => onChange({ ...state, pct })} />}
    </div>
  );
}

registerWidget({
  type: 'calculator',
  label: 'Calculator',
  icon: '🧮',
  category: 'numbers',
  defaultSize: { w: 240, h: 340 },
  initialState: initialCalc,
  Component: Calculator,
});
