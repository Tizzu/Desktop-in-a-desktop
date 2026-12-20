import { CustomInk } from './CustomInk';
import { DrawLayer, type Stroke } from './DrawLayer';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface SketchState { strokes: Stroke[]; ink: string; size: number }

const BOARD = '#2f4a3c';
const CHALKS = ['#f5f1e6', '#ffd966', '#f4a6c0', '#8ecae6'];
const SIZES = [2.6, 6];
const ERASER = { color: BOARD, width: 20 };

function Sketch({ state, onChange }: WidgetProps<SketchState>) {
  const t = useT();
  const erasing = state.ink === BOARD;
  const width = erasing ? ERASER.width : state.size;
  return (
    <div className="sketch" style={{ background: BOARD }}>
      <DrawLayer
        strokes={state.strokes}
        color={state.ink}
        width={width}
        active
        onStroke={(s) => onChange({ ...state, strokes: [...state.strokes, s] })}
      />
      <div className="sketch-tools">
        {CHALKS.map((c) => (
          <button key={c} className={`dot${c === state.ink ? ' on' : ''}`} style={{ background: c }} aria-label={t('Chalk {c}', { c })} onClick={() => onChange({ ...state, ink: c })} />
        ))}
        <CustomInk
          value={erasing ? CHALKS[0]! : state.ink}
          active={!erasing && !CHALKS.includes(state.ink)}
          // La gomma è il colore della lavagna: un colore scelto uguale al suo diventerebbe una gomma, quindi lo si sposta di un soffio.
          onPick={(c) => onChange({ ...state, ink: c.toLowerCase() === BOARD ? '#2f4a3d' : c })}
        />
        <button className={`chip${erasing ? ' on' : ''}`} onClick={() => onChange({ ...state, ink: BOARD })}>{t('Eraser')}</button>
        {SIZES.map((s) => (
          <button key={s} className={`chip${state.size === s && !erasing ? ' on' : ''}`} onClick={() => onChange({ ...state, size: s, ink: erasing ? CHALKS[0]! : state.ink })}>
            {s < 4 ? t('Thin') : t('Thick')}
          </button>
        ))}
        <button className="chip" disabled={state.strokes.length === 0} aria-label={t('Undo')} onClick={() => onChange({ ...state, strokes: state.strokes.slice(0, -1) })}>↶</button>
        <button className="chip" disabled={state.strokes.length === 0} aria-label={t('Clear')} onClick={() => onChange({ ...state, strokes: [] })}>🗑</button>
      </div>
    </div>
  );
}

registerWidget({
  type: 'sketch',
  label: 'Blackboard',
  icon: '🖍️',
  category: 'notes',
  defaultSize: { w: 380, h: 290 },
  initialState: () => ({ strokes: [], ink: CHALKS[0]!, size: SIZES[0]! }),
  Component: Sketch,
});
