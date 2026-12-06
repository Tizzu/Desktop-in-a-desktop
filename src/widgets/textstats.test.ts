import { describe, expect, it } from 'vitest';
import { textStats } from './textstats';

describe('contatore di testo', () => {
  it('testo vuoto: tutto a zero', () => {
    expect(textStats('')).toEqual({ chars: 0, charsNoSpaces: 0, words: 0, sentences: 0, lines: 0, minutes: 0 });
  });

  it('conta caratteri, parole, frasi e righe', () => {
    const s = textStats('Ciao mondo! Come stai?\n\nTutto bene.');
    expect(s.words).toBe(6);
    expect(s.sentences).toBe(3);
    expect(s.lines).toBe(2);
    expect(s.chars).toBe(35);
    expect(s.charsNoSpaces).toBe(29);
  });

  it('le parole con apostrofo, trattino e accenti valgono una', () => {
    expect(textStats("l'università è un po' tardi – dopo-domani").words).toBe(6);
  });

  it('un punto solo o la punteggiatura da sola non sono parole né frasi', () => {
    const s = textStats('... - !');
    expect(s.words).toBe(0);
    expect(s.sentences).toBe(0);
  });

  it('conta i caratteri speciali (emoji) come uno', () => {
    expect(textStats('a😀b').chars).toBe(3);
  });

  it('il tempo di lettura arrotonda per eccesso e parte da un minuto', () => {
    expect(textStats('uno').minutes).toBe(1);
    expect(textStats(Array(201).fill('a').join(' ')).minutes).toBe(2);
  });
});
