import { expect, test, type Locator, type Page } from '@playwright/test';
import { addWidget, appData, openApp, seed, widgetAt, widgets } from './helpers';

// Ore 15:08:30 fisse: l'ora che si legge non cambia mentre il test gira.
const TIME = new Date(2026, 11, 4, 15, 8, 30);

async function setup(page: Page) {
  await page.clock.setFixedTime(TIME);
  await openApp(page);
  await seed(page, appData([], { tilt: false, physics: false }));
  return addWidget(page, 'Clock');
}
const settings = async (w: Locator) => {
  await w.getByRole('button', { name: 'Clock settings' }).click();
  await expect(w.getByLabel('Style', { exact: true })).toBeVisible();
};
const style = (w: Locator, name: string) => w.getByLabel('Style', { exact: true }).selectOption({ label: name });
const done = (w: Locator) => w.getByRole('button', { name: 'Done' }).click();

test.describe('orologio: stili', () => {
  test('di partenza è quello di sempre (digitale, con secondi e data); l\'ingranaggio apre le impostazioni e «Fatto» le chiude', async ({ page }) => {
    const w = await setup(page);
    await expect(w.locator('.clock-time')).toHaveText(/^(15:08:30|3:08:30 ?[ap]m)$/i);
    await expect(w.locator('.clock-date')).toContainText('2026');
    await expect(w.locator('.clock-face')).toHaveCount(0);
    await settings(w);
    await expect(w.getByLabel('Style', { exact: true })).toHaveValue('digital');
    await expect(w.locator('.clock-time')).toHaveCount(0); // nelle impostazioni non c'è l'orologio
    await done(w);
    await expect(w.locator('.clock-time')).toBeVisible();
  });

  test('analogico: le lancette stanno agli angoli giusti, con o senza secondi', async ({ page }) => {
    const w = await setup(page);
    await settings(w);
    await style(w, 'Analog');
    await done(w);
    await expect(w.locator('.clock-face')).toBeVisible();
    await expect(w.locator('.clock-time')).toHaveCount(0);
    const angle = (hand: string) => w.locator(`[data-hand="${hand}"]`).getAttribute('transform');
    expect(await angle('hour')).toBe('rotate(94.25)'); // le 15 sono le 3, più un po' per i minuti
    expect(await angle('minute')).toBe('rotate(51)');
    expect(await angle('second')).toBe('rotate(180)');
    await expect(w.locator('.clock-date')).toBeVisible();

    await settings(w);
    await w.getByRole('checkbox', { name: 'Seconds' }).uncheck();
    await w.getByRole('checkbox', { name: 'Date' }).uncheck();
    await done(w);
    await expect(w.locator('[data-hand="second"]')).toHaveCount(0);
    await expect(w.locator('[data-hand="hour"]')).toBeVisible();
    await expect(w.locator('.clock-date')).toHaveCount(0);
  });

  test('entrambi: quadrante e ora in cifre insieme', async ({ page }) => {
    const w = await setup(page);
    await settings(w);
    await style(w, 'Both');
    await done(w);
    await expect(w.locator('.clock-face')).toBeVisible();
    await expect(w.locator('.clock-time')).toHaveText(/^(15:08:30|3:08:30 ?[ap]m)$/i);
  });

  test('binario: le cifre di ore, minuti e secondi in colonne di punti, a 24 o a 12 ore', async ({ page }) => {
    const w = await setup(page);
    await settings(w);
    await style(w, 'Binary');
    await w.getByLabel('Time format', { exact: true }).selectOption('24');
    await done(w);
    // 15:08:30 → 1 5 | 0 8 | 3 0: i punti accesi sono 1 + 2 + 0 + 1 + 2 + 0
    await expect(w.locator('.bin-col')).toHaveCount(6);
    await expect(w.locator('.bin-dot.on')).toHaveCount(6);
    await expect(w.locator('.bin-dot')).toHaveCount(2 + 4 + 3 + 4 + 3 + 4);

    await settings(w);
    await w.getByLabel('Time format', { exact: true }).selectOption('12'); // le 15 sono le 3: 0 3 | 0 8 | 3 0 → 0 + 2 + 0 + 1 + 2
    await done(w);
    await expect(w.locator('.bin-dot.on')).toHaveCount(5);

    await settings(w);
    await w.getByRole('checkbox', { name: 'Seconds' }).uncheck(); // senza secondi: due colonne in meno
    await done(w);
    await expect(w.locator('.bin-col')).toHaveCount(4);
    await expect(w.locator('.bin-dot.on')).toHaveCount(3);
  });

  test('formato dell\'ora: 24 o 12 ore per l\'orologio digitale', async ({ page }) => {
    const w = await setup(page);
    await settings(w);
    await w.getByLabel('Time format', { exact: true }).selectOption('12');
    await done(w);
    await expect(w.locator('.clock-time')).toHaveText(/^3:08:30 ?[ap]m$/i);
    await settings(w);
    await w.getByLabel('Time format', { exact: true }).selectOption('24');
    await w.getByRole('checkbox', { name: 'Seconds' }).uncheck();
    await done(w);
    await expect(w.locator('.clock-time')).toHaveText('15:08');
  });

  test('le scelte restano dopo aver ricaricato; un orologio salvato senza impostazioni resta digitale', async ({ page }) => {
    const w = await setup(page);
    await settings(w);
    await style(w, 'Binary');
    await done(w);
    await page.waitForTimeout(700); // salvataggio con debounce
    await page.reload();
    await page.locator('.drawer-item').first().waitFor();
    await expect(widgets(page).first().locator('.clock-binary')).toBeVisible();

    // Un orologio dei dati vecchi (stato vuoto) non cambia
    await seed(page, appData([{ ...widgetAt('vecchio', 'clock', 100, 120, {}), w: 260, h: 120 }], { tilt: false, physics: false }));
    await expect(widgets(page).first().locator('.clock-time')).toBeVisible();
  });

  // Orologi di dimensioni diverse, ognuno al suo posto (nei dati di prova le coordinate sono dall'angolo in alto a sinistra).
  const sized = async (page: Page, style: string, sizes: [number, number][]) => {
    await page.clock.setFixedTime(TIME);
    await openApp(page);
    let x = 20;
    const list = sizes.map(([w, h], i) => {
      const o = { ...widgetAt(`c${i}`, 'clock', x, 20, { style }), w, h };
      x += w + 20;
      return o;
    });
    await seed(page, appData(list, { tilt: false, physics: false }));
  };
  const inside = async (inner: Locator, outer: Locator) => {
    const a = (await inner.boundingBox())!, b = (await outer.boundingBox())!;
    expect(a.x).toBeGreaterThanOrEqual(b.x - 0.5);
    expect(a.y).toBeGreaterThanOrEqual(b.y - 0.5);
    expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 0.5);
    expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 0.5);
  };

  test('binario: i punti restano tondi e dentro il widget, e crescono con lui', async ({ page }) => {
    await sized(page, 'binary', [[260, 110], [260, 200], [140, 220], [420, 150]]);
    const dotSize: number[] = [];
    for (let i = 0; i < 4; i++) {
      const w = widgets(page).nth(i);
      const dots = w.locator('.bin-dot');
      expect(await dots.count()).toBe(20);
      for (const d of await dots.all()) {
        const b = (await d.boundingBox())!;
        expect(Math.abs(b.width - b.height)).toBeLessThan(0.6); // tondi, mai ovali
        await inside(d, w.locator('.widget-body'));
      }
      dotSize.push((await dots.first().boundingBox())!.width);
    }
    expect(dotSize[1]!).toBeGreaterThan(dotSize[0]!); // più alto: punti più grandi
  });

  test('entrambi: l\'ora e la data si ridimensionano con l\'altezza e la larghezza e restano dentro il widget', async ({ page }) => {
    await sized(page, 'both', [[300, 100], [300, 230], [200, 260], [160, 120]]);
    const fonts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const w = widgets(page).nth(i);
      await inside(w.locator('.clock-time'), w.locator('.widget-body'));
      await inside(w.locator('.clock-date'), w.locator('.widget-body'));
      await inside(w.locator('.clock-face'), w.locator('.widget-body'));
      const f = parseFloat(await w.locator('.clock-time').evaluate((el) => getComputedStyle(el).fontSize));
      expect(f).toBeGreaterThanOrEqual(14);
      fonts.push(f);
    }
    expect(fonts[1]!).toBeGreaterThan(fonts[0]!); // stessa larghezza, più alto: ora più grande
    expect(fonts[0]!).toBeGreaterThan(fonts[3]!); // più piccolo in tutto: ora più piccola
  });
});
