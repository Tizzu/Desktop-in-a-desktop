import { describe, expect, it } from 'vitest';
import { convert, instantFor, isWorkHour, wallTime } from './zones';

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
