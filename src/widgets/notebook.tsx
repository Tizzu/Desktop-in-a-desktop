import { useLayoutEffect, useRef, useState } from 'react';
import { insertLink, insertRule, parseBlocks, parseInline, setLinePrefix, shiftIndent, toggleCodeBlock, toggleTask, wrapSelection, type Edit, type LineKind } from './markdown';
import { fitCount } from './toolbar';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface NotebookState { text: string; preview: boolean }

const BULLETS = ['•', '◦', '▪'];

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((p, i) =>
        p.kind === 'bold' ? <strong key={i}>{p.text}</strong>
        : p.kind === 'italic' ? <em key={i}>{p.text}</em>
        : p.kind === 'strike' ? <s key={i}>{p.text}</s>
        : p.kind === 'code' ? <code key={i}>{p.text}</code>
        : p.kind === 'link' ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">{p.text}</a>
        : <span key={i}>{p.text}</span>,
      )}
    </>
  );
}

function Notebook({ state, onChange }: WidgetProps<NotebookState>) {
  const t = useT();
  const area = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<Edit | null>(null); // selezione da ripristinare dopo la modifica
  const fmt = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(Infinity); // larghezza che la barra ha a disposizione
  const [more, setMore] = useState(false); // seconda riga aperta

  // La barra sta su una riga: quello che non entra va nella seconda riga, che si apre con «⋯».
  useLayoutEffect(() => {
    const el = fmt.current;
    if (!el) return;
    const measure = () => setRoom(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [state.preview]);

  // Dopo ogni modifica dalla barra il testo cambia: la selezione si rimette sul testo nuovo.
  useLayoutEffect(() => {
    const e = pending.current, el = area.current;
    if (!e || !el) return;
    pending.current = null;
    el.focus();
    el.setSelectionRange(e.start, e.end);
  }, [state.text]);

  const run = (make: (text: string, s: number, e: number) => Edit) => {
    const el = area.current;
    if (!el) return;
    const edit = make(state.text, el.selectionStart, el.selectionEnd);
    if (edit.text === state.text) return; // niente da cambiare: il testo non cambia, quindi la selezione non va ripristinata
    pending.current = edit;
    onChange({ ...state, text: edit.text });
  };
  const wrap = (marker: string) => run((tx, s, e) => wrapSelection(tx, s, e, marker));
  const line = (kind: LineKind) => run((tx, s, e) => setLinePrefix(tx, s, e, kind));
  // In ordine di importanza: se la barra è stretta, gli ultimi finiscono nella seconda riga («⋯»).
  const tools: { label: string; face: React.ReactNode; act: () => void }[] = [
    { label: t('Bold'), face: <b>B</b>, act: () => wrap('**') },
    { label: t('Italic'), face: <i>I</i>, act: () => wrap('*') },
    { label: t('Heading'), face: 'H', act: () => line('heading') },
    { label: t('Bullet list'), face: '•', act: () => line('bullet') },
    { label: t('Checklist'), face: '☑', act: () => line('task') },
    { label: t('Numbered list'), face: '1.', act: () => line('number') },
    { label: t('Indent'), face: '⇥', act: () => run((tx, s, e) => shiftIndent(tx, s, e, 1)) },
    { label: t('Outdent'), face: '⇤', act: () => run((tx, s, e) => shiftIndent(tx, s, e, -1)) },
    { label: t('Link'), face: '🔗', act: () => run(insertLink) },
    { label: t('Strikethrough'), face: <s>S</s>, act: () => wrap('~~') },
    { label: t('Code'), face: <code>{'</>'}</code>, act: () => wrap('`') },
    { label: t('Quote'), face: '❝', act: () => line('quote') },
    { label: t('Code block'), face: <code>{'{ }'}</code>, act: () => run(toggleCodeBlock) },
    { label: t('Divider'), face: '―', act: () => run((tx, s) => insertRule(tx, s)) },
  ];
  const shown = fitCount(room, tools.length);
  const hidden = tools.slice(shown);
  const btn = (b: (typeof tools)[number]) => (
    // mousedown non deve togliere il focus (e la selezione) al testo
    <button key={b.label} className="fmt-btn" aria-label={b.label} title={b.label} onMouseDown={(e) => e.preventDefault()} onClick={b.act}>{b.face}</button>
  );

  return (
    <div className="notebook">
      <div className="notebook-bar">
        <button className={`chip${!state.preview ? ' on' : ''}`} onClick={() => onChange({ ...state, preview: false })}>{t('Write')}</button>
        <button className={`chip${state.preview ? ' on' : ''}`} onClick={() => onChange({ ...state, preview: true })}>{t('Read')}</button>
        {!state.preview && (
          <div className="fmt" role="toolbar" aria-label={t('Formatting')} ref={fmt}>
            {tools.slice(0, shown).map(btn)}
            {hidden.length > 0 && (
              <button className={`fmt-btn${more ? ' on' : ''}`} aria-label={t('More formatting')} title={t('More formatting')} aria-expanded={more} onMouseDown={(e) => e.preventDefault()} onClick={() => setMore(!more)}>⋯</button>
            )}
          </div>
        )}
      </div>
      {!state.preview && more && hidden.length > 0 && (
        <div className="fmt-more" role="toolbar" aria-label={t('More formatting')}>{hidden.map(btn)}</div>
      )}
      {state.preview ? (
        <div className="md">
          {state.text.trim() === '' && <p className="md-empty">{t('Nothing here yet. Switch to “Write”.')}</p>}
          {parseBlocks(state.text).map((b) => {
            if (b.kind === 'blank') return <div key={b.line} className="md-gap" />;
            if (b.kind === 'heading') {
              const H = (`h${b.level}`) as 'h1' | 'h2' | 'h3';
              return <H key={b.line}><Inline text={b.text} /></H>;
            }
            if (b.kind === 'rule') return <hr key={b.line} />;
            if (b.kind === 'quote') return <blockquote key={b.line}><Inline text={b.text} /></blockquote>;
            if (b.kind === 'code') return <pre key={b.line}>{b.text}</pre>;
            if (b.kind === 'item') {
              return (
                <div key={b.line} className="md-item" style={b.depth ? { paddingLeft: b.depth * 18 } : undefined}>
                  {b.num !== undefined ? <span className="md-num">{b.num}.</span> : b.checked === undefined ? <span>{BULLETS[b.depth % BULLETS.length]}</span> : (
                    <input type="checkbox" checked={b.checked} onChange={() => onChange({ ...state, text: toggleTask(state.text, b.line) })} />
                  )}
                  <span className={b.checked ? 'md-done' : ''}><Inline text={b.text} /></span>
                </div>
              );
            }
            return <p key={b.line}><Inline text={b.text} /></p>;
          })}
        </div>
      ) : (
        <textarea
          ref={area}
          className="notebook-text"
          value={state.text}
          placeholder={t('# Title\n- [ ] to do\n**bold**, *italic*')}
          onChange={(e) => onChange({ ...state, text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
              // Sulle righe d'elenco Tab fa rientrare; dove non c'è niente da fare lascia il comportamento normale (cambiare campo).
              const el = e.currentTarget;
              const edit = shiftIndent(state.text, el.selectionStart, el.selectionEnd, e.shiftKey ? -1 : 1);
              if (edit.text !== state.text) { e.preventDefault(); pending.current = edit; onChange({ ...state, text: edit.text }); }
              return;
            }
            if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
            const k = e.key.toLowerCase();
            if (k === 'b' || k === 'i') { e.preventDefault(); wrap(k === 'b' ? '**' : '*'); }
          }}
        />
      )}
    </div>
  );
}

registerWidget({
  type: 'notebook',
  label: 'Notebook',
  icon: '📓',
  category: 'notes',
  defaultSize: { w: 340, h: 400 },
  initialState: () => ({ text: '', preview: false }),
  Component: Notebook,
});
