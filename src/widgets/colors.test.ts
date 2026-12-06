import { describe, expect, it } from 'vitest';
import { addSaved, formats, hexToRgb, MAX_SAVED, parseHex, rgbToHsl, textOn } from './colors';

describe('colori', () => {
  it('legge i colori esadecimali in ogni forma', () => {
    expect(parseHex('#FFAA00')).toBe('#ffaa00');
    expect(parseHex('fa0')).toBe('#ffaa00');
    expect(parseHex(' #abc ')).toBe('#aabbcc');
    expect(parseHex('#ab')).toBeNull();
    expect(parseHex('red')).toBeNull();
    expect(parseHex('#gggggg')).toBeNull();
  });

  it('converte in RGB e HSL', () => {
    expect(hexToRgb('#ff8000')).toEqual([255, 128, 0]);
    expect(rgbToHsl([255, 0, 0])).toEqual([0, 100, 50]);
    expect(rgbToHsl([0, 255, 0])).toEqual([120, 100, 50]);
    expect(rgbToHsl([0, 0, 255])).toEqual([240, 100, 50]);
    expect(rgbToHsl([128, 128, 128])).toEqual([0, 0, 50]);
    expect(rgbToHsl([255, 0, 128])).toEqual([330, 100, 50]);
    expect(formats('#e8a33d')).toEqual({ hex: '#e8a33d', rgb: 'rgb(232, 163, 61)', hsl: 'hsl(36, 79%, 57%)' });
  });

  it('sceglie il testo che si legge sul colore', () => {
    expect(textOn('#ffffff')).toBe('#1a1a1a');
    expect(textOn('#000000')).toBe('#ffffff');
  });

  it('i colori salvati non si ripetono, il più recente è primo, e sono limitati', () => {
    expect(addSaved(['#111111', '#222222'], '#222222')).toEqual(['#222222', '#111111']);
    const many = Array.from({ length: MAX_SAVED }, (_, i) => '#' + String(i).padStart(6, '0'));
    expect(addSaved(many, '#ffffff')).toHaveLength(MAX_SAVED);
    expect(addSaved(many, '#ffffff')[0]).toBe('#ffffff');
  });
});
