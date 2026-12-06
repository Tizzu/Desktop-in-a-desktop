import { useState } from 'react';
import { MAX_REPS, MAX_SETS, newExercise, REST_CHOICES, resetSession, sessionProgress, setReps, setSets, tapSet, type Exercise } from './workout';
import { formatClock, useFinishChime, useTick } from './timerCore';
import { registerWidget, type WidgetProps } from './registry';
import { useT } from '../core/i18n';

interface WorkoutState {
  exercises: Exercise[];
  /** Secondi di recupero tra una serie e l'altra. */
  rest: number;
  /** Quando finisce il recupero in corso (ms), o null. */
  restEnd: number | null;
}

function Workout({ state, onChange }: WidgetProps<WorkoutState>) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const now = Date.now();
  const resting = state.restEnd !== null && now < state.restEnd;
  const finished = state.restEnd !== null && now >= state.restEnd;
  useTick(state.restEnd !== null && now < state.restEnd + 1000, 250);
  useFinishChime(state.restEnd, finished);
  const { done, total } = sessionProgress(state.exercises);

  const patch = (id: string, f: (e: Exercise) => Exercise) => onChange({ ...state, exercises: state.exercises.map((e) => (e.id === id ? f(e) : e)) });
  const add = () => {
    const name = draft.trim();
    if (!name) return;
    onChange({ ...state, exercises: [...state.exercises, newExercise(name)] });
    setDraft('');
  };
  const tap = (ex: Exercise, i: number) => {
    const r = tapSet(ex, i);
    onChange({ ...state, exercises: state.exercises.map((e) => (e.id === ex.id ? r.exercise : e)), restEnd: r.rest ? Date.now() + state.rest * 1000 : null });
  };

  return (
    <div className="workout">
      <input className="todo-input" value={draft} placeholder={t('Add an exercise and press Enter…')} aria-label={t('New exercise')} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
      <div className="wo-status" role="status">
        {resting ? (
          <>
            <b>{t('Rest')} {formatClock(state.restEnd! - now)}</b>
            <button className="chip" onClick={() => onChange({ ...state, restEnd: null })}>{t('Skip')}</button>
          </>
        ) : finished ? (
          <b>{t('Rest is over: next set!')}</b>
        ) : (
          <span>{total === 0 ? t('Add your exercises') : t('{done}/{total} sets', { done, total })}</span>
        )}
      </div>
      <ul className="wo-list">
        {state.exercises.map((ex) => (
          <li key={ex.id}>
            <div className="wo-head">
              <input className="wo-name" value={ex.name} aria-label={t('Exercise name')} onChange={(e) => patch(ex.id, (x) => ({ ...x, name: e.target.value }))} />
              <input type="number" min={1} max={MAX_SETS} value={ex.sets} aria-label={t('Sets of {name}', { name: ex.name })} onChange={(e) => patch(ex.id, (x) => setSets(x, Number(e.target.value)))} />
              <span aria-hidden>×</span>
              <input type="number" min={1} max={MAX_REPS} value={ex.reps} aria-label={t('Reps of {name}', { name: ex.name })} onChange={(e) => patch(ex.id, (x) => setReps(x, Number(e.target.value)))} />
              <button className="icon-btn" aria-label={t('Delete {name}', { name: ex.name })} onClick={() => onChange({ ...state, exercises: state.exercises.filter((x) => x.id !== ex.id) })}>×</button>
            </div>
            <div className="wo-sets">
              {Array.from({ length: ex.sets }, (_, i) => (
                <button key={i} className={`wo-set${i < ex.done ? ' on' : ''}`} aria-pressed={i < ex.done} aria-label={t('Set {n} of {name}', { n: i + 1, name: ex.name })} onClick={() => tap(ex, i)}>
                  {i < ex.done ? '✓' : ex.reps}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <footer className="wo-foot">
        <label>
          {t('Rest')}
          <select value={state.rest} aria-label={t('Rest between sets')} onChange={(e) => onChange({ ...state, rest: Number(e.target.value) })}>
            {[...new Set([...REST_CHOICES, state.rest])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n} s</option>)}
          </select>
        </label>
        <button className="chip" disabled={done === 0} onClick={() => onChange({ ...state, exercises: resetSession(state.exercises), restEnd: null })}>{t('New session')}</button>
      </footer>
    </div>
  );
}

registerWidget({
  type: 'workout',
  label: 'Workout',
  icon: '🏋️',
  category: 'wellbeing',
  defaultSize: { w: 300, h: 360 },
  initialState: () => ({ exercises: [], rest: 60, restEnd: null }),
  hasData: (s: WorkoutState) => s.exercises.length > 0,
  Component: Workout,
});
