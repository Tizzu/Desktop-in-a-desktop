import type { KeyboardEvent } from 'react';
import { addCol, addRow, colName, columnStats, emptyGrid, fmtNum, MAX_COLS, MAX_ROWS, removeCol, removeRow, setCell, type Grid } from './sheet';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface SheetState { rows: Grid }

function Sheet({ state, onChange }: WidgetProps<SheetState>) {
  const t = useT();
  const rows = state.rows;
  const cols = rows[0]?.length ?? 1;
  const stats = Array.from({ length: cols }, (_, c) => columnStats(rows, c));
  const set = (rows: Grid) => onChange({ rows });
  // Invio scende alla cella di sotto, come nei fogli di calcolo.
  const onKey = (e: KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.currentTarget.closest('table')?.querySelector<HTMLInputElement>(`[data-cell="${r + 1}-${c}"]`)?.focus();
  };
  return (
    <div className="sheet">
      <div className="sheet-scroll">
        <table>
          <thead>
            <tr>
              <th aria-hidden />
              {Array.from({ length: cols }, (_, c) => (
                <th key={c} scope="col">
                  {colName(c)}
                  {cols > 1 && <button className="icon-btn" aria-label={t('Delete column {name}', { name: colName(c) })} onClick={() => set(removeCol(rows, c))}>×</button>}
                </th>
              ))}
              <th aria-hidden />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                <th scope="row">{r + 1}</th>
                {row.map((cell, c) => (
                  <td key={c}>
                    <input data-cell={`${r}-${c}`} value={cell} aria-label={`${colName(c)}${r + 1}`} onChange={(e) => set(setCell(rows, r, c, e.target.value))} onKeyDown={(e) => onKey(e, r, c)} />
                  </td>
                ))}
                <td>{rows.length > 1 && <button className="icon-btn" aria-label={t('Delete row {n}', { n: r + 1 })} onClick={() => set(removeRow(rows, r))}>×</button>}</td>
              </tr>
            ))}
          </tbody>
          {stats.some(Boolean) && (
            <tfoot>
              <tr><th scope="row">Σ</th>{stats.map((s, c) => <td key={c} aria-label={t('Sum of column {name}', { name: colName(c) })}>{s ? fmtNum(s.sum) : ''}</td>)}<td /></tr>
              <tr><th scope="row">x̄</th>{stats.map((s, c) => <td key={c} aria-label={t('Average of column {name}', { name: colName(c) })}>{s ? fmtNum(s.avg) : ''}</td>)}<td /></tr>
            </tfoot>
          )}
        </table>
      </div>
      <footer className="sheet-foot">
        <button className="chip" disabled={rows.length >= MAX_ROWS} onClick={() => set(addRow(rows))}>{t('+ Row')}</button>
        <button className="chip" disabled={cols >= MAX_COLS} onClick={() => set(addCol(rows))}>{t('+ Column')}</button>
        <span className="muted">{t('Σ sum · x̄ average, of the numbers in each column')}</span>
      </footer>
    </div>
  );
}

registerWidget({
  type: 'sheet',
  label: 'Table',
  icon: '📋',
  category: 'numbers',
  defaultSize: { w: 380, h: 300 },
  initialState: () => ({ rows: emptyGrid(4, 3) }),
  hasData: (s: SheetState) => s.rows.some((r) => r.some((c) => c.trim() !== '')),
  Component: Sheet,
});
