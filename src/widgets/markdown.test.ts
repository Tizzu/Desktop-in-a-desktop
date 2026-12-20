import { describe, expect, it } from 'vitest';
import { insertLink, insertRule, parseBlocks, parseInline, safeHref, setLinePrefix, shiftIndent, toggleCodeBlock, toggleTask, wrapSelection } from './markdown';

describe('markdown', () => {
  it('riconosce titoli, elenchi e caselle', () => {
    const b = parseBlocks('# Titolo\n- uno\n- [ ] da fare\n- [x] fatto\n\ntesto');
    expect(b.map((x) => x.kind)).toEqual(['heading', 'item', 'item', 'item', 'blank', 'para']);
    expect(b[2]).toMatchObject({ checked: false, text: 'da fare' });
    expect(b[3]).toMatchObject({ checked: true });
  });
  it('analizza grassetto, corsivo e codice', () => {
    expect(parseInline('a **b** *c* `d`').map((i) => i.kind)).toEqual(['text', 'bold', 'text', 'italic', 'text', 'code']);
  });
  it('alterna le caselle sulla riga giusta', () => {
    const t = '- [ ] a\n- [x] b';
    expect(toggleTask(t, 0)).toBe('- [x] a\n- [x] b');
    expect(toggleTask(t, 1)).toBe('- [ ] a\n- [ ] b');
  });
});

describe('modifica del testo', () => {
  it('grassetto: racchiude la selezione e la toglie se già presente', () => {
    expect(wrapSelection('ciao mondo', 5, 10, '**')).toEqual({ text: 'ciao **mondo**', start: 7, end: 12 });
    expect(wrapSelection('ciao **mondo**', 7, 12, '**')).toEqual({ text: 'ciao mondo', start: 5, end: 10 }); // marcatori fuori dalla selezione
    expect(wrapSelection('ciao **mondo**', 5, 14, '**')).toEqual({ text: 'ciao mondo', start: 5, end: 10 }); // marcatori dentro
  });
  it('senza selezione inserisce la coppia con il cursore in mezzo', () => {
    expect(wrapSelection('ab', 1, 1, '*')).toEqual({ text: 'a**b', start: 2, end: 2 });
  });
  it('il corsivo non scambia un grassetto per sé', () => {
    expect(wrapSelection('**x**', 2, 3, '*').text).toBe('***x***');
  });
  it('titoli: i livelli girano e tornano a niente', () => {
    let e = setLinePrefix('testo', 0, 0, 'heading');
    expect(e.text).toBe('# testo');
    e = setLinePrefix(e.text, 0, 0, 'heading'); expect(e.text).toBe('## testo');
    e = setLinePrefix(e.text, 0, 0, 'heading'); expect(e.text).toBe('### testo');
    e = setLinePrefix(e.text, 0, 0, 'heading'); expect(e.text).toBe('testo');
  });
  it('elenchi e caselle: si mettono, si tolgono e si sostituiscono, su più righe', () => {
    expect(setLinePrefix('a\nb\nc', 0, 3, 'bullet').text).toBe('- a\n- b\nc');
    expect(setLinePrefix('- a\n- b', 0, 7, 'bullet').text).toBe('a\nb');
    expect(setLinePrefix('- a', 0, 0, 'task').text).toBe('- [ ] a');
    expect(setLinePrefix('- [x] a', 0, 0, 'task').text).toBe('a');
    expect(setLinePrefix('# a', 0, 0, 'bullet').text).toBe('- a');
  });
  it('agisce sulla riga dove sta il cursore e sposta la selezione di conseguenza', () => {
    const e = setLinePrefix('uno\ndue', 5, 5, 'bullet');
    expect(e.text).toBe('uno\n- due');
    expect([e.start, e.end]).toEqual([7, 7]);
  });
  it('il barrato è riconosciuto', () => {
    expect(parseInline('a ~~b~~').map((i) => i.kind)).toEqual(['text', 'strike']);
  });
});

describe('citazioni, elenchi numerati, codice, linee e link', () => {
  it('riconosce i nuovi blocchi', () => {
    const b = parseBlocks('> citato\n1. uno\n12. due\n---\n```\n- non è un elenco\n\nriga\n```\ndopo');
    expect(b.map((x) => x.kind)).toEqual(['quote', 'item', 'item', 'rule', 'code', 'para']);
    expect(b[0]).toMatchObject({ text: 'citato' });
    expect(b[2]).toMatchObject({ num: 12, text: 'due' });
    expect(b[4]).toMatchObject({ text: '- non è un elenco\n\nriga', line: 4 });
  });
  it('un blocco di codice senza chiusura arriva fino alla fine', () => {
    const b = parseBlocks('```\na\nb');
    expect(b).toEqual([{ kind: 'code', text: 'a\nb', line: 0 }]);
  });
  it('"***" è una linea, non un elenco', () => {
    expect(parseBlocks('***')[0]!.kind).toBe('rule');
  });
  it('elenco numerato su più righe, e si toglie', () => {
    const e = setLinePrefix('a\nb\nc', 0, 5, 'number');
    expect(e.text).toBe('1. a\n2. b\n3. c');
    expect(setLinePrefix(e.text, 0, e.text.length, 'number').text).toBe('a\nb\nc');
  });
  it('citazione: si mette, si toglie e sostituisce altri prefissi', () => {
    expect(setLinePrefix('a', 0, 0, 'quote').text).toBe('> a');
    expect(setLinePrefix('> a', 0, 0, 'quote').text).toBe('a');
    expect(setLinePrefix('- a', 0, 0, 'quote').text).toBe('> a');
    expect(setLinePrefix('> a', 0, 0, 'bullet').text).toBe('- a');
  });
  it('link: usa la selezione e lascia selezionato l\'indirizzo', () => {
    const e = insertLink('vai al sito ora', 7, 11);
    expect(e.text).toBe('vai al [sito](https://) ora');
    expect(e.text.slice(e.start, e.end)).toBe('https://');
    expect(insertLink('', 0, 0).text).toBe('[link](https://)');
  });
  it('i link si riconoscono solo con indirizzi sicuri', () => {
    expect(parseInline('a [x](https://e.com) b').map((i) => i.kind)).toEqual(['text', 'link', 'text']);
    expect(parseInline('[x](https://e.com)')[0]).toMatchObject({ text: 'x', href: 'https://e.com' });
    expect(parseInline('[x](javascript:alert(1))')[0]!.kind).toBe('text');
    expect(safeHref('JAVASCRIPT:1')).toBeNull();
    expect(safeHref('mailto:a@b.it')).toBe('mailto:a@b.it');
  });
  it('blocco di codice: avvolge le righe e le libera', () => {
    const e = toggleCodeBlock('a\nb\nc', 2, 3);
    expect(e.text).toBe('a\n```\nb\n```\nc');
    expect(e.text.slice(e.start, e.end)).toBe('b');
    const back = toggleCodeBlock(e.text, e.start, e.end);
    expect(back.text).toBe('a\nb\nc');
    expect(back.text.slice(back.start, back.end)).toBe('b');
  });
  it('linea: va sotto la riga del cursore, con righe vuote attorno', () => {
    expect(insertRule('uno\ndue', 1).text).toBe('uno\n\n---\n\ndue');
    const e = insertRule('uno', 0);
    expect(e.text).toBe('uno\n\n---\n');
    expect(e.start).toBe(e.text.length);
  });
});

describe('rientro degli elenchi', () => {
  it('il parser misura il rientro (2 spazi o un tab per livello, fino a 4)', () => {
    const b = parseBlocks('- a\n  - b\n\t\t1. c\n' + ' '.repeat(20) + '- d');
    expect(b.map((x) => (x.kind === 'item' ? x.depth : -1))).toEqual([0, 1, 2, 4]);
  });
  it('Tab aumenta il rientro delle righe d\'elenco e lascia stare le altre', () => {
    const e = shiftIndent('- a\ntesto\n1. b', 0, 15, 1);
    expect(e.text).toBe('  - a\ntesto\n  1. b');
  });
  it('Maiusc+Tab lo riduce, anche di un tab, senza andare sotto zero', () => {
    expect(shiftIndent('    - a', 0, 0, -1).text).toBe('  - a');
    expect(shiftIndent('\t- a', 0, 0, -1).text).toBe('- a');
    expect(shiftIndent('- a', 0, 0, -1).text).toBe('- a');
  });
  it('si ferma al livello massimo e non tocca il testo normale', () => {
    const deep = ' '.repeat(8) + '- a';
    expect(shiftIndent(deep, 0, 0, 1).text).toBe(deep);
    expect(shiftIndent('solo testo', 0, 0, 1).text).toBe('solo testo');
  });
  it('la selezione segue il testo spostato', () => {
    const e = shiftIndent('- uno\n- due', 2, 11, 1);
    expect(e.text).toBe('  - uno\n  - due');
    expect(e.text.slice(e.start, e.end)).toBe('uno\n  - due');
  });
  it('i pulsanti di elenco tengono il rientro; titoli e citazioni lo tolgono', () => {
    expect(setLinePrefix('  - a', 0, 0, 'number').text).toBe('  1. a');
    expect(setLinePrefix('  - a', 0, 0, 'task').text).toBe('  - [ ] a');
    expect(setLinePrefix('  - a', 0, 0, 'bullet').text).toBe('  a');
    expect(setLinePrefix('  - a', 0, 0, 'heading').text).toBe('# a');
    expect(setLinePrefix('  - a', 0, 0, 'quote').text).toBe('> a');
  });
});
