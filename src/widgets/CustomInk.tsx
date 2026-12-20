import { useT } from '../core/i18n';

interface Props {
  /** Colore che il selettore mostra e da cui parte. */
  value: string;
  /** Vero se il colore in uso è uno scelto qui (non uno dei colori pronti): il pallino si evidenzia e prende quel colore. */
  active: boolean;
  onPick: (color: string) => void;
}

/** Un pallino in più accanto ai colori pronti: apre il selettore di colori del browser per sceglierne uno qualsiasi. */
export function CustomInk({ value, active, onPick }: Props) {
  const t = useT();
  return (
    <label className={`dot custom${active ? ' on' : ''}`} style={active ? { background: value } : undefined} title={t('Custom colour')}>
      <input type="color" value={value} aria-label={t('Custom colour')} onChange={(e) => onPick(e.target.value)} />
    </label>
  );
}
