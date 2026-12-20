import { describe, expect, it } from 'vitest';
import { CITIES, OFFSETS, convert, customId, instantFor, isWorkHour, parseCustom, view, wallTime } from './zones';

const day = { y: 2026, m: 12, d: 4 };

describe('fusi orari', () => {
  it('converte con l’ora solare', () => {
    expect(convert(day, '15:00', 'Europe/Rome', 'America/New_York')).toEqual({ h: 9, mi: 0, dayDiff: 0 });
    expect(convert(day, '15:00', 'Europe/Rome', 'Asia/Tokyo')).toEqual({ h: 23, mi: 0, dayDiff: 0 });
    expect(convert(day, '15:00', 'Europe/Rome', 'Asia/Kolkata')).toEqual({ h: 19, mi: 30, dayDiff: 0 }); // fuso con mezz'ora
  });

  it('segnala il giorno prima o dopo', () => {
    expect(convert(day, '23:30', 'Europe/Rome', 'Asia/Tokyo')).toEqual({ h: 7, mi: 30, dayDiff: 1 });
    expect(convert(day, '02:00', 'Australia/Sydney', 'Europe/Rome')).toEqual({ h: 16, mi: 0, dayDiff: -1 });
  });

  it('tiene conto dell’ora legale', () => {
    const summer = { y: 2026, m: 7, d: 1 };
    expect(convert(summer, '12:00', 'Europe/Rome', 'America/New_York')).toEqual({ h: 6, mi: 0, dayDiff: 0 });
    expect(convert(summer, '12:00', 'Europe/London', 'Europe/Rome')).toEqual({ h: 13, mi: 0, dayDiff: 0 });
    // Nei giorni a cavallo del cambio d'ora europeo e americano la differenza non è quella di sempre.
    expect(convert({ y: 2026, m: 3, d: 30 }, '12:00', 'Europe/Rome', 'America/New_York')).toEqual({ h: 6, mi: 0, dayDiff: 0 });
  });

  it('stesso fuso: nessun cambio; orari scritti male: null', () => {
    expect(convert(day, '08:15', 'Europe/Rome', 'Europe/Rome')).toEqual({ h: 8, mi: 15, dayDiff: 0 });
    expect(convert(day, '25:00', 'Europe/Rome', 'Asia/Tokyo')).toBeNull();
    expect(convert(day, '', 'Europe/Rome', 'Asia/Tokyo')).toBeNull();
    expect(convert(day, '9:60', 'Europe/Rome', 'Asia/Tokyo')).toBeNull();
  });

  it('istante e orologio sono inversi', () => {
    const w = { y: 2026, m: 12, d: 4, h: 15, mi: 0 };
    expect(wallTime(instantFor(w, 'Europe/Rome'), 'Europe/Rome')).toEqual(w);
    expect(instantFor(w, 'Europe/Rome')).toBe(Date.UTC(2026, 11, 4, 14, 0));
  });

  it('orario di lavoro', () => {
    expect([8, 9, 17, 18].map(isWorkHour)).toEqual([false, true, true, false]);
  });
});

describe('posti scelti a mano (scarto fisso dal UTC)', () => {
  const kathmandu = customId('Kathmandu', '+05:45')!;

  it('l\'identificatore si crea e si rilegge', () => {
    expect(kathmandu).toBe('utc+05:45|Kathmandu');
    expect(parseCustom(kathmandu)).toEqual({ offset: '+05:45', minutes: 345, name: 'Kathmandu' });
    expect(parseCustom(customId('  Casa   mia | x ', '-03:30')!)).toEqual({ offset: '-03:30', minutes: -210, name: 'Casa mia x' });
    expect(parseCustom('Europe/Rome')).toBeNull();
  });
  it('nome vuoto o scarto non valido: niente', () => {
    expect(customId('   ', '+01:00')).toBeNull();
    expect(customId('X', 'UTC+1')).toBeNull();
    expect(customId('X', '+1:00')).toBeNull();
  });
  it('il nome si accorcia a 30 caratteri', () => {
    expect(parseCustom(customId('x'.repeat(50), '+00:00')!)!.name).toHaveLength(30);
  });

  it('converte da e verso un fuso con nome', () => {
    // Roma in ora solare è UTC+1: le 15:00 a Roma sono le 14:00 UTC, quindi le 19:45 a Kathmandu
    expect(convert(day, '15:00', 'Europe/Rome', kathmandu)).toEqual({ h: 19, mi: 45, dayDiff: 0 });
    expect(convert(day, '19:45', kathmandu, 'Europe/Rome')).toEqual({ h: 15, mi: 0, dayDiff: 0 });
    expect(convert(day, '23:00', kathmandu, 'Europe/Rome')).toEqual({ h: 18, mi: 15, dayDiff: 0 });
  });
  it('segnala il giorno dopo e prima', () => {
    expect(convert(day, '23:30', 'Europe/Rome', kathmandu)).toEqual({ h: 4, mi: 15, dayDiff: 1 });
    expect(convert(day, '01:00', kathmandu, 'Europe/Rome')).toEqual({ h: 20, mi: 15, dayDiff: -1 });
  });
  it('non segue l\'ora legale: lo scarto è lo stesso d\'estate', () => {
    const summer = { y: 2026, m: 7, d: 1 };
    expect(convert(summer, '12:00', 'Europe/Rome', kathmandu)).toEqual({ h: 15, mi: 45, dayDiff: 0 }); // Roma è UTC+2
    expect(convert(summer, '12:00', customId('Fisso', '+01:00')!, 'Europe/London')).toEqual({ h: 12, mi: 0, dayDiff: 0 }); // Londra è UTC+1 d'estate
  });
  it('istante e orologio sono inversi anche per uno scarto negativo', () => {
    const id = customId('Là', '-09:30')!;
    const w = { y: 2026, m: 12, d: 4, h: 8, mi: 5 };
    expect(wallTime(instantFor(w, id), id)).toEqual(w);
    expect(instantFor(w, id)).toBe(Date.UTC(2026, 11, 4, 17, 35));
  });
  it('si legge in UTC spostato', () => {
    expect(view(kathmandu)).toEqual({ tz: 'UTC', shift: 345 * 60_000 });
    expect(view('Asia/Tokyo')).toEqual({ tz: 'Asia/Tokyo', shift: 0 });
  });

  it('gli scarti disponibili sono ordinati, senza doppioni, e arrivano da −12:00 a +14:00', () => {
    expect(OFFSETS[0]).toBe('-12:00');
    expect(OFFSETS.at(-1)).toBe('+14:00');
    expect(new Set(OFFSETS).size).toBe(OFFSETS.length);
    const mins = OFFSETS.map((o) => parseCustom(`utc${o}|x`)!.minutes);
    expect(mins).toEqual([...mins].sort((a, b) => a - b));
    for (const o of ['+05:30', '+05:45', '+08:45', '+12:45', '-09:30', '+00:00']) expect(OFFSETS).toContain(o);
    for (const o of ['+05:15', '+14:30', '-12:30']) expect(OFFSETS).not.toContain(o);
  });
});

describe('elenco dei posti', () => {
  it('ogni fuso è accettato dal motore e dà un\'ora (un nome sbagliato farebbe cadere il widget)', () => {
    for (const z of Object.keys(CITIES)) {
      const w = wallTime(Date.UTC(2026, 11, 4, 12, 0), z);
      expect(w.d, z).toBeGreaterThanOrEqual(3);
      expect(w.h, z).toBeGreaterThanOrEqual(0);
    }
  });
  it('i nomi non si ripetono e ce ne sono tanti', () => {
    const names = Object.values(CITIES);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(60);
  });
  it('le ore note tornano: Roma, New York, Tokyo, Kolkata e Kathmandu alle 12:00 UTC di dicembre', () => {
    const at = (z: string) => { const w = wallTime(Date.UTC(2026, 11, 4, 12, 0), z); return `${w.h}:${String(w.mi).padStart(2, '0')}`; };
    expect(at('UTC')).toBe('12:00');
    expect(at('Europe/Rome')).toBe('13:00');
    expect(at('America/New_York')).toBe('7:00');
    expect(at('Asia/Tokyo')).toBe('21:00');
    expect(at('Asia/Kolkata')).toBe('17:30');
    expect(at('Asia/Kathmandu')).toBe('17:45');
  });
});
