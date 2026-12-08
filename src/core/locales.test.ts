import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Nome e descrizione dell'estensione, tradotti per il browser e per lo Store (chrome.i18n, cartella public/_locales).
const DIR = 'public/_locales';
const load = (lang: string) => JSON.parse(readFileSync(`${DIR}/${lang}/messages.json`, 'utf8')) as Record<string, { message: string }>;
const langs = readdirSync(DIR);

describe('lingue del manifest (_locales)', () => {
  it('ci sono inglese (di partenza) e italiano', () => {
    expect(langs.sort()).toEqual(['en', 'it']);
  });

  it('ogni lingua ha le stesse chiavi dell\'inglese, e nessun testo vuoto', () => {
    const base = Object.keys(load('en')).sort();
    for (const lang of langs) {
      const msgs = load(lang);
      expect(Object.keys(msgs).sort(), lang).toEqual(base);
      for (const k of base) expect(msgs[k]!.message.trim(), `${lang}.${k}`).not.toBe('');
    }
  });

  it('la descrizione non supera i 132 caratteri ammessi dal manifest', () => {
    for (const lang of langs) expect(load(lang).extDescription!.message.length, lang).toBeLessThanOrEqual(132);
  });

  it('il manifest usa quei messaggi e ha una lingua di partenza che esiste', () => {
    const cfg = readFileSync('wxt.config.ts', 'utf8');
    expect(cfg).toContain("default_locale: 'en'");
    expect(cfg).toContain('__MSG_extName__');
    expect(cfg).toContain('__MSG_extDescription__');
    expect(existsSync(`${DIR}/en/messages.json`)).toBe(true);
  });
});
