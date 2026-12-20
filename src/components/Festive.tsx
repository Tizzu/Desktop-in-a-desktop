import type { CSSProperties } from 'react';
import type { Festival } from '../core/festivals';

const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** Particelle che scendono (o salgono). Posizioni e tempi sono fissi (niente caso, così non cambiano a ogni disegno); i ritardi negativi le fanno partire già a metà strada. */
function Particles({ glyphs, count }: { glyphs: string[]; count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={css({
            '--x': `${(i * 53 + 11) % 97}%`,
            '--s': `${16 + ((i * 7) % 13)}px`,
            '--d': `${12 + ((i * 5) % 9)}s`,
            '--w': `-${((i * 37) % 120) / 10}s`,
            '--dx': `${i % 2 ? '' : '-'}${20 + ((i * 13) % 40)}px`,
          })}
        >
          {glyphs[i % glyphs.length]}
        </i>
      ))}
    </>
  );
}

/** Pipistrelli: ognuno attraversa la tela in diagonale, da un angolo in basso a quello opposto in alto, poi aspetta un po'. */
function Bats() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <b key={i} className={`fx-bat${i % 2 ? ' r' : ''}`} style={css({ '--d': `${14 + i * 2}s`, '--w': `-${i * 4.5}s`, '--s': `${24 + (i % 2) * 6}px` })}>🦇</b>
      ))}
    </>
  );
}

const SPARKS = 18;
const BURSTS = [
  { x: '20%', y: '32%', c: '#e0a020', d: 8, w: -1, r: 78 },
  { x: '72%', y: '24%', c: '#d0405a', d: 9, w: -4.5, r: 90 },
  { x: '46%', y: '52%', c: '#3a9ad0', d: 7.5, w: -6, r: 70 },
  { x: '86%', y: '56%', c: '#8a5ad0', d: 8.5, w: -2.5, r: 64 },
];

/** Fuochi d'artificio: un razzo sale, poi scoppia in un anello di scintille che si spegne. Ogni scoppio ha il suo ritmo. */
function Fireworks() {
  return (
    <>
      {BURSTS.map((b, k) => (
        <span key={k} className="fw" style={css({ '--x': b.x, '--y': b.y, '--c': b.c, '--d': `${b.d}s`, '--w': `${b.w}s` })}>
          <span className="fw-up" />
          {Array.from({ length: SPARKS }, (_, i) => (
            <span key={i} className="fw-spark" style={css({ '--a': `${(i * 360) / SPARKS}deg`, '--r': `${i % 2 ? b.r * 0.7 : b.r}px` })} />
          ))}
        </span>
      ))}
    </>
  );
}

const STARS = [[8, 10], [20, 24], [33, 8], [46, 20], [58, 6], [64, 30], [78, 14]];

/** Mare in basso (due onde che scorrono piano) e sole o luna (con qualche stella) in alto a destra: niente cade. */
function Seaside({ sky }: { sky: 'sun' | 'moon' }) {
  return (
    <>
      {sky === 'sun' ? <div className="fx-sun" /> : (
        <>
          {STARS.map(([x, y], i) => <u key={i} className="fx-star" style={css({ '--x': `${x}%`, '--y': `${y}%`, '--w': `-${i * 0.7}s` })} />)}
          <div className="fx-moon" />
        </>
      )}
      <div className="fx-sea">
        <div className="fx-wave back" />
        <div className="fx-wave front" />
      </div>
    </>
  );
}

/**
 * Animazione della festa, dietro i widget: ogni festa ha la sua. Non intercetta il mouse e si spegne con
 * `prefers-reduced-motion` (vedi styles.css).
 */
export function Festive({ festival, sky = 'sun' }: { festival: Festival; sky?: 'sun' | 'moon' }) {
  return (
    <div className={`festive-fx${festival.rising ? ' up' : ''}`} data-festival={festival.id} aria-hidden>
      {festival.id === 'summer' && <Seaside sky={sky} />}
      {festival.id === 'newyear' && <Fireworks />}
      {festival.id === 'halloween' && <Bats />}
      {festival.glyphs.length > 0 && <Particles glyphs={festival.glyphs} count={festival.id === 'halloween' ? 10 : 14} />}
    </div>
  );
}
