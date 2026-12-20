import fs from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';

export const widgets = (page: Page) => page.locator('.canvas .widget');

/** La finestra di conferma dell'app (non quella del browser). */
export const confirmBox = (page: Page) => page.getByRole('alertdialog');

/** Risponde alla finestra di conferma: `true` conferma, `false` annulla (gli avvisi hanno solo «OK»). */
export async function answer(page: Page, ok: boolean) {
  const box = confirmBox(page);
  await expect(box).toBeVisible();
  await box.locator(ok ? '.confirm-yes' : '.confirm-no').click();
  await expect(box).toHaveCount(0);
}

/** Apre le impostazioni (una finestra sopra la pagina), sulla categoria indicata. */
export async function openSettings(page: Page, category?: string) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  if (category) await page.getByRole('tab', { name: category, exact: true }).click();
}

/** Chiude le impostazioni: finché sono aperte coprono la pagina. */
export async function closeSettings(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toHaveCount(0);
}

/** Chiude la visita guidata del primo avvio e le novità di una versione, se ci sono: altrimenti coprono la pagina. */
export async function dismissTour(page: Page, opts: { keepChangelog?: boolean } = {}) {
  const skip = page.getByRole('button', { name: 'Skip tour' });
  if (await skip.isVisible()) {
    await skip.click();
    await expect(skip).toBeHidden();
    // Saltarla è una modifica da salvare: se si aspetta il salvataggio, non sovrascrive i dati che il test scrive subito dopo.
    // (se il database è bloccato apposta dal test, non c'è niente da attendere)
    await expect.poll(async () => (await readSaved(page))?.settings?.tourDone, { timeout: 3000 }).toBe(true).catch(() => {});
  }
  const news = page.getByRole('dialog', { name: 'What\'s new' });
  if (!opts.keepChangelog && (await news.isVisible())) {
    await news.getByRole('button', { name: 'Close' }).click();
    await expect(news).toBeHidden();
    await expect.poll(async () => (await readSaved(page))?.settings?.seenVersion, { timeout: 3000 }).toBe(VERSION).catch(() => {});
  }
}

export async function openApp(page: Page) {
  await page.goto('/newtab.html');
  await page.locator('.drawer-item').first().waitFor();
  await dismissTour(page);
}

/** Trascina un tool dal cassetto fino al punto (x, y) della finestra e lo lascia lì. */
export async function dragToolTo(page: Page, label: string, x: number, y: number) {
  const tool = page.locator(`.drawer-item[aria-label="${label}"] .tool`);
  await tool.scrollIntoViewIfNeeded();
  const box = (await tool.boundingBox())!;
  // La parte alta del tool è nascosta dietro la barra: si afferra quella che sporge sotto.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 14);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 10 });
  await page.mouse.up();
}

export const position = (w: Locator) =>
  w.evaluate((el) => ({ x: parseFloat((el as HTMLElement).style.left), y: parseFloat((el as HTMLElement).style.top) }));

/** Trascina un widget dalla sua barra del titolo, di (dx, dy). */
export async function dragWidget(page: Page, w: Locator, dx: number, dy: number, steps = 8) {
  const box = (await w.locator('.widget-bar').boundingBox())!;
  const sx = box.x + 40, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx + dx, sy + dy, { steps });
  await page.mouse.up();
}

/**
 * Come `dragWidget`, ma il gesto avviene tutto dentro la pagina: un grande spostamento, poi una coda di sei movimenti a
 * 10 ms l'uno dall'altro (la velocità del lancio si misura su questi), e il rilascio subito dopo l'ultimo. Il lancio parte
 * solo se il rilascio segue l'ultimo movimento di meno di 80 ms: con due chiamate separate a Playwright, su una macchina
 * lenta, quel margine può non bastare. `speed` è in px/ms; l'inerzia porta il widget avanti di circa 250 volte tanto (px); sotto 0,3 il lancio non parte.
 */
export async function flingWidget(page: Page, w: Locator, dx: number, speed = 0.7) {
  const box = (await w.locator('.widget-bar').boundingBox())!;
  const sx = box.x + 40, sy = box.y + box.height / 2;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.evaluate(async ({ sx, sy, dx, step }) => {
    const at = (type: string, x: number) => window.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: sy, bubbles: true, buttons: 1 }));
    const TAIL = 6;
    at('pointermove', sx + dx - TAIL * step);
    for (let i = TAIL - 1; i >= 0; i--) {
      await new Promise((r) => setTimeout(r, 10));
      at('pointermove', sx + dx - i * step);
    }
    at('pointerup', sx + dx); // senza attese: subito dopo l'ultimo movimento
  }, { sx, sy, dx, step: speed * 10 });
}

/** Aspetta che la posizione di un widget smetta di cambiare (fine del lancio con inerzia). */
export async function settled(w: Locator) {
  let prev = JSON.stringify(await position(w));
  await expect
    .poll(async () => {
      await w.page().waitForTimeout(150);
      const now = JSON.stringify(await position(w));
      const same = now === prev;
      prev = now;
      return same;
    }, { timeout: 8000 })
    .toBe(true);
}

// --- Dati di partenza scritti direttamente nel database, per provare casi che a mano sono scomodi ---

// Le novità dell'ultima versione si mostrano solo a chi aggiorna: i dati di prova partono già "visti".
const VERSION = JSON.parse(fs.readFileSync('package.json', 'utf8')).version as string;

export const DEFAULT_SETTINGS = { language: 'en', tilt: true, physics: true, drawerStyle: 'tucked', categories: true, searchBar: false, searchKey: '\\', theme: 'warm', tourDone: true, timerSound: true, seenVersion: VERSION, privacyKey: 'Ctrl+Shift+h', privacyNotice: 'center', privacyOnLeave: false, privacyIdle: 0, activeCategory: 'all', hiddenWidgets: [] };

export function appData(widgetList: unknown[], settings: Record<string, unknown> = {}) {
  return {
    version: 2,
    activeWorkspaceId: 'w',
    settings: { ...DEFAULT_SETTINGS, ...settings },
    workspaces: [{ id: 'w', name: 'Space 1', order: 0, widgets: widgetList }],
  };
}

export const widgetAt = (id: string, type: string, x: number, y: number, state: unknown = {}) =>
  ({ id, type, x, y, w: 260, h: 200, z: 1, rot: 0, state });

/** Scrive `data` nel database (che l'app ha già creato aprendosi) e ricarica la pagina. */
export async function seed(page: Page, data: unknown, opts: { keepChangelog?: boolean } = {}) {
  await page.evaluate(
    (d) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('desktop-in-a-desktop', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction('app', 'readwrite');
          tx.objectStore('app').put(d, 'data');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    data,
  );
  await page.reload();
  await page.locator('.drawer-item').first().waitFor();
  await dismissTour(page, opts);
}

/** Legge cosa c'è salvato nel database. */
export const readSaved = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<any>((resolve, reject) => {
        const open = indexedDB.open('desktop-in-a-desktop', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result.transaction('app').objectStore('app').get('data');
          get.onsuccess = () => resolve(get.result);
        };
      }),
  );

/** Trascina un tool nel punto (x, y) della finestra e restituisce il widget creato. */
export async function addWidget(page: Page, label: string, x = 420, y = 260) {
  const before = await widgets(page).count();
  await dragToolTo(page, label, x, y);
  await expect(widgets(page)).toHaveCount(before + 1);
  return widgets(page).nth(before);
}
