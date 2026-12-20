import { expect, test, type Locator, type Page } from '@playwright/test';
import { appData, closeSettings, dismissTour, openApp, openSettings, seed, widgetAt } from './helpers';

// Le feste vestono la scrivania solo nei loro giorni e solo se acceso: qui l'orologio è fisso su date diverse.
const NATALE = new Date(2026, 11, 20, 12);
const GIORNO_QUALUNQUE = new Date(2026, 5, 15, 12);

async function avvia(page: Page, data: Date, settings: Record<string, unknown> = {}) {
  await page.clock.setFixedTime(data);
  await openApp(page);
  await seed(page, appData([widgetAt('a', 'postit', 100, 100)], { physics: false, tilt: false, ...settings }));
}
const festa = (page: Page) => page.evaluate(() => document.documentElement.dataset.festival ?? null);
const particelle = (page: Page) => page.locator('.canvas .festive-fx i');

test.describe('temi per le feste', () => {
  test('di partenza è tutto spento, anche nel giorno della festa', async ({ page }) => {
    await avvia(page, NATALE);
    expect(await festa(page)).toBeNull();
    await expect(particelle(page)).toHaveCount(0);
  });

  test('colori e animazione sono indipendenti', async ({ page }) => {
    await avvia(page, NATALE, { festiveColors: true });
    expect(await festa(page)).toBe('winter');
    await expect(particelle(page)).toHaveCount(0);

    await avvia(page, NATALE, { festiveEffects: true });
    expect(await festa(page)).toBeNull(); // niente colori: resta il tema scelto
    await expect(particelle(page)).toHaveCount(14);
    await expect(page.locator('.festive-fx')).toHaveAttribute('data-festival', 'winter');
  });

  test('i colori cambiano davvero lo sfondo, sopra il tema scelto, e tornano fuori dai giorni della festa', async ({ page }) => {
    await avvia(page, NATALE, { theme: 'sea' });
    const sfondo = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const normale = await sfondo();
    await avvia(page, NATALE, { theme: 'sea', festiveColors: true });
    expect(await sfondo()).not.toBe(normale);
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('sea'); // il tema resta, la festa sta sopra
    await avvia(page, GIORNO_QUALUNQUE, { theme: 'sea', festiveColors: true, festiveEffects: true });
    expect(await festa(page)).toBeNull();
    await expect(particelle(page)).toHaveCount(0);
    expect(await sfondo()).toBe(normale);
  });

  test('una festa esclusa non scatta', async ({ page }) => {
    await avvia(page, NATALE, { festiveColors: true, festiveEffects: true, festivalsOff: ['winter'] });
    expect(await festa(page)).toBeNull();
    await expect(particelle(page)).toHaveCount(0);
  });

  test('le feste d\'inverno arrivano fino al 6 gennaio; Capodanno (31 dic e 1 gen) lo sostituisce, e se è escluso tornano le feste d\'inverno', async ({ page }) => {
    const tema = async (data: Date, off: string[] = []) => {
      await avvia(page, data, { festiveColors: true, festivalsOff: off });
      return festa(page);
    };
    expect(await tema(new Date(2027, 0, 5, 12))).toBe('winter');
    expect(await tema(new Date(2027, 0, 7, 12))).toBeNull();
    expect(await tema(new Date(2026, 11, 31, 12))).toBe('newyear');
    expect(await tema(new Date(2027, 0, 1, 12))).toBe('newyear');
    expect(await tema(new Date(2026, 11, 31, 12), ['newyear'])).toBe('winter');
  });

  test('feste d\'estate: tutto agosto; e niente Pasqua', async ({ page }) => {
    const tema = async (data: Date) => { await avvia(page, data, { festiveColors: true }); return festa(page); };
    expect(await tema(new Date(2026, 6, 31, 12))).toBeNull();
    expect(await tema(new Date(2026, 7, 1, 12))).toBe('summer');
    expect(await tema(new Date(2026, 7, 31, 12))).toBe('summer');
    expect(await tema(new Date(2026, 8, 1, 12))).toBeNull();
    expect(await tema(new Date(2026, 3, 5, 12))).toBeNull(); // Pasqua 2026
  });

  test('Halloween e San Valentino solo nel loro giorno', async ({ page }) => {
    const tema = async (data: Date) => { await avvia(page, data, { festiveColors: true }); return festa(page); };
    expect(await tema(new Date(2026, 9, 30, 12))).toBeNull();
    expect(await tema(new Date(2026, 9, 31, 12))).toBe('halloween');
    expect(await tema(new Date(2027, 1, 13, 12))).toBeNull();
    expect(await tema(new Date(2027, 1, 14, 12))).toBe('valentine');
  });

  test('l\'animazione sta dietro i widget e non intercetta il mouse', async ({ page }) => {
    await avvia(page, NATALE, { festiveEffects: true });
    const fx = page.locator('.canvas .festive-fx');
    expect(await fx.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    // Il centro del widget risponde al widget, non allo strato.
    const b = (await page.locator('.canvas .widget').boundingBox())!;
    const cima = await page.evaluate(([x, y]) => (document.elementFromPoint(x!, y!) as HTMLElement).closest('.widget') !== null, [b.x + b.width / 2, b.y + b.height / 2]);
    expect(cima).toBe(true);
  });

  // Ferma un'animazione CSS a un istante preciso (senza ritardo), così posizione e opacità sono deterministiche.
  const alMs = (el: Locator, nome: string, ms: number) =>
    el.evaluate((e, [n, t]) => {
      const a = e.getAnimations().find((x) => (x as CSSAnimation).animationName === n)!;
      a.pause();
      a.effect!.updateTiming({ delay: 0 });
      a.currentTime = t as number;
    }, [nome, ms] as const);
  const tela = (page: Page) => page.locator('.canvas').evaluate((c) => { const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const rect = (el: Locator) => el.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });

  test('Halloween: i pipistrelli volano da un angolo in basso a quello opposto in alto; il resto cade', async ({ page }) => {
    await avvia(page, new Date(2026, 9, 31, 12), { festiveEffects: true });
    await expect(page.locator('.festive-fx .fx-bat')).toHaveCount(4);
    await expect(particelle(page)).toHaveCount(10); // zucche e fantasmi che cadono: niente pipistrelli tra loro
    const c = await tela(page);
    const dalBasso = page.locator('.fx-bat:not(.r)').first(), dalDestra = page.locator('.fx-bat.r').first();
    await alMs(dalBasso, 'bat-fly', 0);
    let b = await rect(dalBasso);
    expect(b.x).toBeLessThan(c.x + c.w * 0.15);
    expect(b.y).toBeGreaterThan(c.y + c.h * 0.8); // parte in basso a sinistra
    await alMs(dalBasso, 'bat-fly', 14000 * 0.7);
    b = await rect(dalBasso);
    expect(b.x).toBeGreaterThan(c.x + c.w * 0.85);
    expect(b.y).toBeLessThan(c.y + c.h * 0.15); // arriva in alto a destra
    await alMs(dalDestra, 'bat-fly', 0);
    b = await rect(dalDestra);
    expect(b.x).toBeGreaterThan(c.x + c.w * 0.85);
    expect(b.y).toBeGreaterThan(c.y + c.h * 0.8); // l'altra parte in basso a destra
    await alMs(dalDestra, 'bat-fly', 16000 * 0.7);
    b = await rect(dalDestra);
    expect(b.x).toBeLessThan(c.x + c.w * 0.15);
    expect(b.y).toBeLessThan(c.y + c.h * 0.15); // e arriva in alto a sinistra
    await alMs(dalDestra, 'bat-fly', 16000 * 0.9);
    expect(await dalDestra.evaluate((e) => getComputedStyle(e).opacity)).toBe('0'); // poi sparisce, e aspetta il prossimo giro
  });

  test('Capodanno: fuochi d\'artificio, con razzo e scintille che si aprono in un anello e si spengono', async ({ page }) => {
    await avvia(page, new Date(2026, 11, 31, 12), { festiveEffects: true });
    await expect(page.locator('.fw')).toHaveCount(4);
    await expect(page.locator('.fw-spark')).toHaveCount(72);
    await expect(particelle(page)).toHaveCount(0); // niente cose che cadono
    const scoppio = page.locator('.fw').first();
    const spark = scoppio.locator('.fw-spark').first(); // angolo 0: a destra del centro
    const razzo = scoppio.locator('.fw-up');
    await alMs(spark, 'fw-burst', 8000 * 0.1);
    expect(await spark.evaluate((e) => getComputedStyle(e).opacity)).toBe('0'); // prima dello scoppio è spenta
    await alMs(razzo, 'fw-rocket', 8000 * 0.08);
    expect(Number(await razzo.evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.3); // il razzo sale
    await alMs(spark, 'fw-burst', 8000 * 0.42);
    expect(Number(await spark.evaluate((e) => getComputedStyle(e).opacity))).toBeGreaterThan(0.5);
    const c = await rect(scoppio), s = await rect(spark);
    expect(Math.abs(s.x + s.w / 2 - (c.x + 78))).toBeLessThan(4); // a raggio pieno (78 px) dal centro
    expect(Math.abs(s.y + s.h / 2 - c.y)).toBeLessThan(4);
    await alMs(spark, 'fw-burst', 8000 * 0.8);
    expect(await spark.evaluate((e) => getComputedStyle(e).opacity)).toBe('0'); // si spegne
  });

  test('Vacanze estive: mare in basso e sole in alto, senza niente che cade', async ({ page }) => {
    await avvia(page, new Date(2026, 7, 12, 12), { festiveEffects: true });
    await expect(particelle(page)).toHaveCount(0);
    const c = await tela(page), mare = await rect(page.locator('.fx-sea')), sole = await rect(page.locator('.fx-sun'));
    expect(Math.abs(mare.y + mare.h - (c.y + c.h))).toBeLessThan(1.5); // appoggiato sul fondo
    expect(mare.h).toBeGreaterThanOrEqual(70);
    expect(mare.w).toBeCloseTo(c.w, 0); // largo quanto la tela
    expect(sole.y + sole.h / 2).toBeLessThan(c.y + c.h * 0.25); // in alto
    expect(sole.x + sole.w / 2).toBeGreaterThan(c.x + c.w * 0.5); // da un lato
    const nomi = await page.locator('.fx-wave').evaluateAll((els) => els.flatMap((e) => e.getAnimations().map((a) => (a as CSSAnimation).animationName)));
    expect(nomi).toContain('sea-drift');
    expect(await page.locator('.festive-fx').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  });

  test('cielo d\'estate: sole di giorno, luna di notte, o sempre uno dei due a scelta', async ({ page }) => {
    const cielo = async (ora: number, extra: Record<string, unknown> = {}) => {
      await avvia(page, new Date(2026, 7, 12, ora), { festiveEffects: true, ...extra });
      return { sole: await page.locator('.fx-sun').count(), luna: await page.locator('.fx-moon').count(), stelle: await page.locator('.fx-star').count() };
    };
    expect(await cielo(12)).toEqual({ sole: 1, luna: 0, stelle: 0 });
    expect(await cielo(22)).toEqual({ sole: 0, luna: 1, stelle: 7 });
    expect(await cielo(6)).toMatchObject({ luna: 1 });
    expect(await cielo(22, { summerSky: 'sun' })).toMatchObject({ sole: 1, luna: 0 });
    expect(await cielo(12, { summerSky: 'moon' })).toMatchObject({ sole: 0, luna: 1 });
    // La luna sta in alto, da un lato, dietro i widget, e non cade niente.
    await cielo(22);
    const c = await tela(page), l = await rect(page.locator('.fx-moon'));
    expect(l.y + l.h / 2).toBeLessThan(c.y + c.h * 0.25);
    expect(l.x + l.w / 2).toBeGreaterThan(c.x + c.w * 0.5);
    await expect(particelle(page)).toHaveCount(0);
  });

  test('«Cielo» nelle impostazioni, sotto le vacanze estive: compare solo con l\'animazione accesa e l\'estate non esclusa, e vale subito', async ({ page }) => {
    await avvia(page, new Date(2026, 7, 12, 12));
    await openSettings(page, 'Appearance');
    const scelta = page.getByRole('combobox', { name: 'Sky', exact: true });
    await expect(scelta).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Festive animation' }).check();
    await expect(page.getByRole('checkbox', { name: 'Winter holidays (15 Dec – 6 Jan)' })).toBeEnabled();
    await expect(scelta).toHaveValue('auto');
    await scelta.selectOption('moon');
    await page.getByRole('checkbox', { name: 'Summer holidays (August)' }).uncheck();
    await expect(scelta).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Summer holidays (August)' }).check();
    await closeSettings(page);
    await expect(page.locator('.fx-moon')).toHaveCount(1); // a mezzogiorno, ma scelta la luna
    await expect(page.locator('.fx-sun')).toHaveCount(0);
  });

  test('dalle impostazioni: si accendono, compare l\'elenco delle feste e la scelta resta dopo il ricaricamento', async ({ page }) => {
    await avvia(page, NATALE);
    await openSettings(page, 'Appearance');
    // L'elenco delle feste si vede sempre, ma è disattivato finché colori e animazione sono spenti.
    await expect(page.getByRole('checkbox', { name: 'Winter holidays (15 Dec – 6 Jan)' })).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Festive colours' }).check();
    await page.getByRole('checkbox', { name: 'Festive animation' }).check();
    await closeSettings(page);
    expect(await festa(page)).toBe('winter');
    await expect(particelle(page)).toHaveCount(14);

    await openSettings(page, 'Appearance');
    await page.getByRole('checkbox', { name: 'Winter holidays (15 Dec – 6 Jan)' }).uncheck();
    await closeSettings(page);
    expect(await festa(page)).toBeNull();
    await expect(particelle(page)).toHaveCount(0);

    await page.reload();
    await dismissTour(page);
    expect(await festa(page)).toBeNull();
    await openSettings(page, 'Appearance');
    await expect(page.getByRole('checkbox', { name: 'Festive colours' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Winter holidays (15 Dec – 6 Jan)' })).not.toBeChecked();
  });

  test('nelle impostazioni: riga di stato (adesso / prossima) e schede ordinate, dentro il pannello', async ({ page }) => {
    await avvia(page, new Date(2026, 5, 15, 12));
    await openSettings(page, 'Appearance');
    await expect(page.getByRole('status').filter({ hasText: 'Next:' })).toHaveText('Next: Summer holidays, in 47 days');
    await closeSettings(page);

    await avvia(page, new Date(2026, 9, 30, 12));
    await openSettings(page, 'Appearance');
    await expect(page.getByRole('status').filter({ hasText: 'Next:' })).toHaveText('Next: Halloween, tomorrow');
    await closeSettings(page);

    await avvia(page, new Date(2026, 7, 12, 12), { festiveEffects: true });
    await openSettings(page, 'Appearance');
    await expect(page.getByRole('status').filter({ hasText: 'Right now:' })).toHaveText('Right now: Summer holidays');
    // Le cinque schede sono tutte nel pannello, senza sovrapporsi, e la sotto-opzione sta dentro quella estiva.
    const dialogo = await rect(page.getByRole('dialog', { name: 'Settings', exact: true }));
    const schede = page.locator('.festive-card');
    await expect(schede).toHaveCount(5);
    const box: { x: number; y: number; w: number; h: number }[] = [];
    for (let i = 0; i < 5; i++) {
      await schede.nth(i).scrollIntoViewIfNeeded();
      const b = await rect(schede.nth(i));
      expect(b.x).toBeGreaterThanOrEqual(dialogo.x);
      expect(b.x + b.w).toBeLessThanOrEqual(dialogo.x + dialogo.w);
      expect(b.w).toBeGreaterThan(150); // spaziose: niente schede strette
      box.push(b);
    }
    // Colonne senza sovrapposizioni (si confrontano le schede a due a due, in coordinate della pagina intera).
    const tutte = await schede.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
      const a = tutte[i]!, b = tutte[j]!;
      expect(a[0]! < b[2]! && b[0]! < a[2]! && a[1]! < b[3]! && b[1]! < a[3]!, `schede ${i} e ${j} sovrapposte`).toBe(false);
    }
    const estate = schede.filter({ hasText: 'Summer holidays' });
    await expect(estate.getByRole('combobox', { name: 'Sky', exact: true })).toBeVisible();
    // Il menu ha lo stesso aspetto degli altri delle impostazioni (stesso font, senza il bordo del browser).
    const stile = (l: Locator) => l.evaluate((e) => { const c = getComputedStyle(e); return { font: c.fontFamily, bordo: c.borderTopWidth, raggio: c.borderTopLeftRadius }; });
    await page.getByRole('tab', { name: 'Privacy', exact: true }).click();
    const altro = await stile(page.getByRole('combobox').first());
    await page.getByRole('tab', { name: 'Appearance', exact: true }).click();
    const sky = await stile(estate.getByRole('combobox', { name: 'Sky', exact: true }));
    expect(sky.font).toBe(altro.font);
    expect(sky.bordo).toBe('0px');
    expect(sky.raggio).toBe(altro.raggio);
    // Una festa esclusa si attenua.
    await schede.filter({ hasText: 'Halloween' }).getByRole('checkbox').uncheck();
    await expect(schede.filter({ hasText: 'Halloween' })).toHaveClass(/off/);
  });

  test('il changelog mette in risalto i temi per le feste', async ({ page }) => {
    await avvia(page, GIORNO_QUALUNQUE);
    await openSettings(page, 'About');
    await page.getByRole('button', { name: 'What\'s new', exact: true }).click();
    await expect(page.locator('.log-highlight').first()).toContainText('festive themes');
  });
});
