import { describe, expect, it } from 'vitest';
import { it as italiano } from './i18n.it';
import { activeFestival, nextFestival, skyAt, FESTIVALS, getFestivalPreview, setFestivalPreview, subscribeFestivalPreview } from './festivals';

const on = (y: number, m: number, d: number, off: string[] = []) => activeFestival(new Date(y, m - 1, d, 12), off)?.id ?? null;

describe('festa in corso', () => {
  it('Feste d\'inverno dal 15 dicembre al 6 gennaio, con Capodanno al posto suo il 31 e l\'1', () => {
    expect(on(2026, 12, 14)).toBeNull();
    expect(on(2026, 12, 15)).toBe('winter');
    expect(on(2026, 12, 30)).toBe('winter');
    expect(on(2026, 12, 31)).toBe('newyear');
    expect(on(2027, 1, 1)).toBe('newyear');
    expect(on(2027, 1, 2)).toBe('winter');
    expect(on(2027, 1, 6)).toBe('winter');
    expect(on(2027, 1, 7)).toBeNull();
  });
  it('Capodanno escluso: quei due giorni tornano alle feste d\'inverno; feste d\'inverno escluse: restano solo i due giorni di Capodanno', () => {
    expect(on(2026, 12, 31, ['newyear'])).toBe('winter');
    expect(on(2027, 1, 1, ['newyear'])).toBe('winter');
    expect(on(2026, 12, 20, ['newyear'])).toBe('winter');
    expect(on(2026, 12, 31, ['winter'])).toBe('newyear');
    expect(on(2027, 1, 3, ['winter'])).toBeNull();
    expect(on(2026, 12, 31, ['winter', 'newyear'])).toBeNull();
  });
  it('San Valentino e Halloween solo nel giorno', () => {
    expect(on(2027, 2, 13)).toBeNull();
    expect(on(2027, 2, 14)).toBe('valentine');
    expect(on(2027, 2, 15)).toBeNull();
    expect(on(2026, 10, 30)).toBeNull();
    expect(on(2026, 10, 31)).toBe('halloween');
    expect(on(2026, 11, 1)).toBeNull();
  });
  it('feste d\'estate: tutto agosto, e solo agosto', () => {
    expect(on(2026, 7, 31)).toBeNull();
    expect(on(2026, 8, 1)).toBe('summer');
    expect(on(2026, 8, 15)).toBe('summer');
    expect(on(2026, 8, 31)).toBe('summer');
    expect(on(2026, 9, 1)).toBeNull();
    expect(on(2026, 8, 15, ['summer'])).toBeNull();
  });
  it('la Pasqua non è più una festa', () => {
    expect(FESTIVALS.map((f) => f.id)).not.toContain('easter');
    for (const [m, d] of [[3, 2], [3, 5], [4, 1], [3, 28]] as const) expect(on(2026, m, d)).toBeNull();
  });
  it('una festa esclusa non scatta; le altre sì', () => {
    expect(on(2026, 12, 20, ['winter'])).toBeNull();
    expect(on(2026, 12, 20, ['halloween'])).toBe('winter');
  });
  it('un giorno qualunque non ha feste', () => {
    expect(on(2026, 6, 15)).toBeNull();
  });
  it('ogni festa ha un nome; cadono particelle solo dove l\'animazione è fatta di particelle', () => {
    for (const f of FESTIVALS) expect(f.label).toBeTruthy();
    const senza = FESTIVALS.filter((f) => f.glyphs.length === 0).map((f) => f.id).sort();
    expect(senza).toEqual(['newyear', 'summer']); // fuochi d\'artificio; mare e sole
  });
});

describe('anteprima', () => {
  it('si imposta e si toglie, e avvisa chi ascolta (fino a che non smette)', () => {
    let n = 0;
    const off = subscribeFestivalPreview(() => n++);
    expect(getFestivalPreview()).toBeNull();
    setFestivalPreview('summer');
    expect(getFestivalPreview()).toBe('summer');
    setFestivalPreview(null);
    expect(getFestivalPreview()).toBeNull();
    expect(n).toBe(2);
    off();
    setFestivalPreview('halloween');
    expect(n).toBe(2);
    setFestivalPreview(null);
  });
});

describe('cielo d\'estate', () => {
  const at = (h: number, m = 0) => new Date(2026, 7, 12, h, m);
  it('di giorno il sole (dalle 7 alle 20), la luna il resto', () => {
    expect(skyAt(at(6, 59))).toBe('moon');
    expect(skyAt(at(7))).toBe('sun');
    expect(skyAt(at(12))).toBe('sun');
    expect(skyAt(at(19, 59))).toBe('sun');
    expect(skyAt(at(20))).toBe('moon');
    expect(skyAt(at(0))).toBe('moon');
  });
  it('la scelta dell\'utente vince sull\'ora', () => {
    expect(skyAt(at(23), 'sun')).toBe('sun');
    expect(skyAt(at(12), 'moon')).toBe('moon');
    expect(skyAt(at(12), 'auto')).toBe('sun');
  });
});

describe('prossima festa', () => {
  const next = (y: number, m: number, d: number, off: string[] = []) => { const n = nextFestival(new Date(y, m - 1, d, 15), off); return n && { id: n.festival.id, days: n.days }; };
  it('oggi, se è in corso; altrimenti la prima che arriva, con i giorni che mancano', () => {
    expect(next(2026, 8, 15)).toEqual({ id: 'summer', days: 0 });
    expect(next(2026, 6, 15)).toEqual({ id: 'summer', days: 47 });
    expect(next(2026, 10, 30)).toEqual({ id: 'halloween', days: 1 });
    expect(next(2026, 11, 1)).toEqual({ id: 'winter', days: 44 });
    expect(next(2027, 2, 14)).toEqual({ id: 'valentine', days: 0 });
  });
  it('salta le feste escluse; se sono tutte escluse non c\'è niente', () => {
    expect(next(2026, 6, 15, ['summer'])).toEqual({ id: 'halloween', days: 138 });
    expect(next(2026, 12, 31, ['newyear'])).toEqual({ id: 'winter', days: 0 });
    expect(nextFestival(new Date(2026, 5, 15), ['halloween', 'winter', 'newyear', 'valentine', 'summer'])).toBeNull();
  });
});

describe('testi delle schede', () => {
  it('ogni festa ha icona, descrizione e traduzione italiana di nome e descrizione', () => {
    for (const f of FESTIVALS) {
      expect(f.icon).toBeTruthy();
      expect(italiano[f.label], f.label).toBeTruthy();
      expect(italiano[f.blurb], f.blurb).toBeTruthy();
    }
  });
});
