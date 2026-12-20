import { expect, test, type Page } from '@playwright/test';
import { addWidget, appData, closeSettings, openApp, openSettings, readSaved, seed, widgetAt, widgets } from './helpers';

const fresh = async (page: Page) => {
  await openApp(page);
  await seed(page, appData([], { tilt: false }));
};
const reload = async (page: Page) => {
  await page.waitForTimeout(600); // salvataggio con debounce
  await page.reload();
  await page.locator('.drawer-item').first().waitFor();
};
const tool = (page: Page, label: string) => page.locator(`.drawer-item[aria-label="${label}"]`);

test.describe('visibilità dei widget', () => {
  test('si nasconde un widget: sparisce dal cassetto, resta sulla scrivania, e la scelta resta dopo la ricarica', async ({ page }) => {
    await openApp(page);
    await seed(page, appData([widgetAt('c', 'calculator', 0, 0)], { tilt: false }));
    await expect(tool(page, 'Calculator')).toHaveCount(1);

    await openSettings(page, 'Widget visibility');
    await expect(page.getByRole('status')).toHaveText('All widgets are shown');
    await expect(page.locator('.vis-cat[open]')).toHaveCount(7); // le categorie sono aperte: i singoli widget si vedono subito
    await page.getByRole('checkbox', { name: /Calculator/ }).uncheck();
    await expect(page.getByRole('status')).toHaveText('1 hidden');
    await closeSettings(page);

    await expect(tool(page, 'Calculator')).toHaveCount(0);
    await expect(widgets(page)).toHaveCount(1); // quello già sulla scrivania non cambia
    await expect.poll(async () => (await readSaved(page)).settings.hiddenWidgets).toEqual(['calculator']);

    await reload(page);
    await expect(tool(page, 'Calculator')).toHaveCount(0);
    await expect(widgets(page)).toHaveCount(1);

    await openSettings(page, 'Widget visibility');
    await page.getByRole('button', { name: 'Show all', exact: true }).click();
    await closeSettings(page);
    await expect(tool(page, 'Calculator')).toHaveCount(1);
  });

  test('una categoria intera: la sua scheda sparisce dal cassetto e il cassetto aperto torna su "All"', async ({ page }) => {
    await openApp(page);
    await seed(page, appData([], { tilt: false, activeCategory: 'fun' }));
    await expect(page.getByRole('tab', { name: 'Fun', exact: true })).toHaveAttribute('aria-selected', 'true');

    await openSettings(page, 'Widget visibility');
    await page.getByRole('checkbox', { name: 'Show all in Fun' }).uncheck();
    await closeSettings(page);

    await expect(page.getByRole('tab', { name: 'Fun', exact: true })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'All', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(tool(page, 'Dice and coin')).toHaveCount(0);
    await expect(tool(page, 'Calculator')).toHaveCount(1);
  });
});

test.describe('widget nuovi (0.8.0)', () => {
  test('tabella: somme e medie per colonna, Invio scende, righe e colonne si aggiungono', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Table');
    await w.getByLabel('A1', { exact: true }).fill('2');
    await w.getByLabel('A2', { exact: true }).fill('4,5');
    await w.getByLabel('A3', { exact: true }).fill('abc');
    await expect(w.getByLabel('Sum of column A')).toHaveText('6.5');
    await expect(w.getByLabel('Average of column A')).toHaveText('3.25');
    await w.getByLabel('B1', { exact: true }).fill('7');
    await w.getByLabel('B1', { exact: true }).press('Enter');
    await expect(w.getByLabel('B2', { exact: true })).toBeFocused();

    await w.getByRole('button', { name: '+ Row' }).click();
    await w.getByRole('button', { name: '+ Column' }).click();
    await expect(w.getByLabel('D1', { exact: true })).toBeVisible();
    await expect(w.getByLabel('A5', { exact: true })).toBeVisible();
    await w.getByRole('button', { name: 'Delete row 5' }).click({ force: true });
    await expect(w.getByLabel('A5', { exact: true })).toHaveCount(0);

    await reload(page);
    await expect(widgets(page).first().getByLabel('A2', { exact: true })).toHaveValue('4,5');
  });

  test('lista da fare riutilizzabile: si tolgono le spunte invece di eliminare le voci', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'To do');
    for (const x of ['pane', 'latte']) { await w.getByPlaceholder('Add and press Enter…').fill(x); await w.getByPlaceholder('Add and press Enter…').press('Enter'); }
    await w.getByRole('checkbox').first().check();
    await expect(w.getByRole('button', { name: 'Remove done' })).toBeVisible();

    await w.getByRole('button', { name: 'Reusable', exact: true }).click();
    await expect(w.getByRole('button', { name: 'Remove done' })).toHaveCount(0);
    await w.getByRole('button', { name: 'Untick all' }).click();
    await expect(w.getByRole('checkbox').first()).not.toBeChecked();
    await expect(w.locator('.todo-list li')).toHaveCount(2); // le voci restano
    await expect(w.getByRole('button', { name: 'Untick all' })).toBeDisabled();

    await reload(page);
    await expect(widgets(page).first().getByRole('button', { name: 'Reusable', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('conto alla rovescia che si ripete: una data passata passa alla prossima', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'Countdown');
    await w.getByLabel('Date').fill('2020-12-24T18:00');
    await expect(w.locator('.timer-note').last()).toHaveText('ago'); // senza ripetizione è passata
    await w.getByLabel('Repeat').selectOption('yearly');
    await expect(w.locator('.timer-note').last()).toHaveText('to go');
    await expect(w.locator('.countdown-value b').first()).toHaveText('20'); // dal 4 al 24 dicembre 2026
  });

  test('orologio mondiale: il pianificatore converte l’ora e segnala il giorno dopo', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'World clock');
    await w.getByRole('tab', { name: 'Meeting planner' }).click();
    await w.getByLabel('City to start from').selectOption('Europe/Rome');
    await w.getByLabel('Time', { exact: true }).fill('15:00');
    const row = (city: string) => w.locator('li', { hasText: city });
    await expect(row('New York').locator('strong')).toHaveText('09:00');
    await expect(row('Tokyo').locator('strong')).toHaveText('23:00');
    await expect(row('Rome').locator('strong')).toHaveText('15:00');
    await w.getByLabel('Time', { exact: true }).fill('23:30');
    await expect(row('Tokyo').locator('strong')).toHaveText('07:30');
    await expect(row('Tokyo')).toContainText('next day');
    await w.getByRole('tab', { name: 'Now' }).click();
    await expect(w.getByLabel('City to start from')).toHaveCount(0);
  });

  test('orologio mondiale: la legenda usa lo stesso pallino che segna l\'orario di lavoro, in qualunque tema', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'World clock');
    await w.getByRole('tab', { name: 'Meeting planner' }).click();
    await w.getByLabel('City to start from').selectOption('Europe/Rome');
    await w.getByLabel('Time', { exact: true }).fill('15:00');
    const hint = w.locator('.world-hint');
    await expect(hint).toContainText('Working hours (9–18)');
    await expect(hint).not.toContainText('Green');
    // Il pallino della legenda ha lo stesso colore di quello accanto agli orari di lavoro
    const color = (loc: ReturnType<typeof w.locator>, pseudo?: string) => loc.evaluate((el, ps) => getComputedStyle(el, ps ?? null).color, pseudo);
    expect(await color(hint.locator('.world-dot'))).toBe(await color(w.locator('li.work strong').first(), '::before'));
  });

  test('orologio mondiale: tante città in ordine alfabetico, e un posto scelto a mano con il suo scarto dal UTC', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'World clock');
    const add = w.getByLabel('Add city');
    const names = await add.locator('option').allTextContents();
    expect(names.length).toBeGreaterThan(60);
    expect(names).toContain('Paris');
    expect(names).toContain('Kathmandu');
    const cities = names.slice(1, -1); // senza «+ Add city…» e «Custom…»
    expect(cities).toEqual([...cities].sort((a, b) => a.localeCompare(b, 'en')));
    expect(names.at(-1)).toBe('Custom…');

    await add.selectOption({ label: 'Paris' });
    await expect(w.locator('li', { hasText: 'Paris' })).toHaveCount(1);
    await expect(add.locator('option', { hasText: 'Paris' })).toHaveCount(0); // già aggiunta

    // Custom…: nome e scarto
    await add.selectOption({ label: 'Custom…' });
    const name = w.getByLabel('City name');
    await expect(name).toBeVisible();
    await expect(w.getByRole('button', { name: 'Add', exact: true })).toBeDisabled(); // senza nome non si aggiunge
    await name.fill('Casa di Anna');
    await w.getByLabel('Offset from UTC').selectOption('+05:45');
    await w.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(name).toHaveCount(0); // il modulo si chiude
    await expect(w.locator('li', { hasText: 'Casa di Anna' })).toHaveCount(1);

    // Il pianificatore la usa come ogni altra: 15:00 a Roma (UTC+1 d'inverno) = 19:45 a UTC+5:45
    await w.getByRole('tab', { name: 'Meeting planner' }).click();
    await w.getByLabel('City to start from').selectOption('Europe/Rome');
    await w.getByLabel('Time', { exact: true }).fill('15:00');
    await expect(w.locator('li', { hasText: 'Casa di Anna' }).locator('strong')).toHaveText('19:45');
    await expect(w.locator('li', { hasText: 'Paris' }).locator('strong')).toHaveText('15:00');
    // ...e si può usare come punto di partenza
    await w.getByLabel('City to start from').selectOption({ label: 'Casa di Anna' });
    await w.getByLabel('Time', { exact: true }).fill('08:00');
    await expect(w.locator('li', { hasText: 'Rome' }).locator('strong')).toHaveText('03:15');

    // Resta dopo il ricaricamento, e si toglie come le altre
    await page.waitForTimeout(700);
    await page.reload();
    await page.locator('.drawer-item').first().waitFor();
    const again = widgets(page).first();
    await expect(again.locator('li', { hasText: 'Casa di Anna' })).toHaveCount(1);
    await again.getByRole('button', { name: 'Remove Casa di Anna' }).click();
    await expect(again.locator('li', { hasText: 'Casa di Anna' })).toHaveCount(0);
  });

  test('lavagna: la matrice smista le carte per quadrante, ✓ le manda in Fatto', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Board', 300, 260);
    for (const x of ['tasse', 'palestra']) { await w.getByLabel('New card').fill(x); await w.getByLabel('New card').press('Enter'); }
    await w.getByRole('tab', { name: 'Priority matrix' }).click();
    await expect(w.getByRole('region', { name: 'Not sorted' })).toContainText('tasse');
    await w.getByLabel('Quadrant of tasse').selectOption({ label: 'Do first' });
    await w.getByLabel('Quadrant of palestra').selectOption({ label: 'Schedule' });
    await expect(w.getByRole('region', { name: 'Not sorted' })).toHaveCount(0);
    await expect(w.getByRole('region', { name: 'Do first' })).toContainText('tasse');
    await expect(w.getByRole('region', { name: 'Schedule' })).toContainText('palestra');

    await w.getByRole('button', { name: 'Mark tasse as done' }).click();
    await expect(w.getByRole('region', { name: 'Do first' })).not.toContainText('tasse');
    await w.getByRole('tab', { name: 'Columns' }).click();
    await expect(w.getByRole('region', { name: 'Done' })).toContainText('tasse');
    await expect(w.getByRole('region', { name: 'To do' })).toContainText('palestra');

    await reload(page);
    await widgets(page).first().getByRole('tab', { name: 'Priority matrix' }).click();
    await expect(widgets(page).first().getByRole('region', { name: 'Schedule' })).toContainText('palestra');
  });

  test('calcolatrice: scientifica, da programmatore, percentuali e mance', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Calculator');
    const keys = async (list: string[]) => { for (const k of list) await w.getByRole('button', { name: k, exact: true }).click(); };

    await w.getByLabel('Mode').selectOption({ label: 'Scientific' });
    await keys(['9', '√']);
    await expect(w.locator('.calc-display')).toHaveText('3');
    await keys(['C', '3', '0', 'sin']);
    await expect(w.locator('.calc-display')).toHaveText('0.5');
    await w.getByLabel('Angle unit').click();
    await expect(w.getByLabel('Angle unit')).toHaveText('RAD');

    await w.getByLabel('Mode').selectOption({ label: 'Programmer' });
    await keys(['2', '5', '5']);
    await w.getByRole('button', { name: /^HEX/ }).click();
    await expect(w.locator('.calc-display')).toHaveText('FF');
    await expect(w.getByRole('button', { name: /^BIN/ })).toContainText('11111111');
    await expect(w.getByRole('button', { name: '9', exact: true })).toBeEnabled();
    await w.getByRole('button', { name: /^BIN/ }).click();
    await expect(w.getByRole('button', { name: '9', exact: true })).toBeDisabled(); // in binario solo 0 e 1

    await w.getByLabel('Mode').selectOption({ label: 'Percent & tip' });
    await w.getByLabel('Bill').fill('100');
    await w.getByLabel('Tip (%)').fill('10');
    await w.getByLabel('People').fill('4');
    await expect(w.locator('.pct-result')).toContainText('110.00');
    await expect(w.locator('.pct-result')).toContainText('27.50');
    await w.getByLabel('What to work out').selectOption({ label: 'Discount' });
    await w.getByLabel('Price').fill('80');
    await w.getByLabel('Discount (%)').fill('25');
    await expect(w.locator('.pct-result')).toContainText('60.00');

    await reload(page);
    await expect(widgets(page).first().getByLabel('Mode')).toHaveValue('percent');
    await widgets(page).first().getByLabel('Mode').selectOption({ label: 'Basic' });
    await expect(widgets(page).first().locator('.calc-display')).toHaveText('0.5'); // la basica ricorda il suo conto
  });

  test('allenamento: ogni serie fatta avvia il recupero, che si può saltare', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'Workout');
    await w.getByLabel('New exercise').fill('Squat');
    await w.getByLabel('New exercise').press('Enter');
    await expect(w.getByRole('status')).toHaveText('0/3 sets');
    await w.getByRole('button', { name: 'Set 1 of Squat' }).click();
    await expect(w.getByRole('status')).toContainText('Rest 01:00');
    await page.clock.runFor(10_000);
    await expect(w.getByRole('status')).toContainText('Rest 00:5');
    await w.getByRole('button', { name: 'Skip' }).click();
    await expect(w.getByRole('status')).toHaveText('1/3 sets');
    await w.getByRole('button', { name: 'Set 3 of Squat' }).click(); // salta alla terza: segna anche la seconda
    await expect(w.getByRole('status')).toHaveText('3/3 sets'); // l'ultima serie non chiede recupero
    await w.getByRole('button', { name: 'New session' }).click();
    await expect(w.getByRole('status')).toHaveText('0/3 sets');
  });

  test('tracker di valori: un valore al giorno, variazione e voci', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 4, 10, 0, 0) });
    await fresh(page);
    const w = await addWidget(page, 'Value tracker');
    await w.getByLabel('Unit').fill('kg');
    await w.getByLabel('Date').fill('2026-12-01');
    await w.getByLabel('Value').fill('72,5');
    await w.getByLabel('Value').press('Enter');
    await w.getByLabel('Date').fill('2026-12-03');
    await w.getByLabel('Value').fill('71');
    await w.getByLabel('Value').press('Enter');
    await expect(w.locator('.tr-last')).toHaveText('71 kg');
    await expect(w.locator('.tr-change')).toContainText('-1.5 kg since the first entry');
    await expect(w.getByRole('img', { name: 'Chart of the last 2 entries' })).toBeVisible();
    await w.getByLabel('Value').fill('70'); // stesso giorno: sostituisce
    await w.getByLabel('Value').press('Enter');
    await expect(w.locator('.tr-list li')).toHaveCount(2);
    await expect(w.locator('.tr-last')).toHaveText('70 kg');
    await w.getByRole('button', { name: 'Delete the entry of 2026-12-03' }).click({ force: true });
    await expect(w.locator('.tr-list li')).toHaveCount(1);

    await reload(page);
    await expect(widgets(page).first().locator('.tr-last')).toHaveText('72.5 kg');
  });

  test('lista di lettura: stato che gira, voto e filtri', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Reading list');
    await w.getByLabel('New title').fill('Dune');
    await w.getByLabel('New title').press('Enter');
    await w.getByLabel('New title').fill('Solaris');
    await w.getByLabel('New title').press('Enter');
    await expect(w.getByRole('tab', { name: /^Planned 2/ })).toBeVisible();
    await w.getByRole('button', { name: /^Dune: Planned/ }).click(); // → In progress
    await w.getByRole('button', { name: /^Dune: In progress/ }).click(); // → Finished
    await w.getByRole('button', { name: 'Rate 4 of 5' }).click();
    await expect(w.getByRole('button', { name: 'Rate 4 of 5' })).toHaveAttribute('aria-pressed', 'true');
    await expect(w.getByRole('button', { name: 'Rate 5 of 5' })).toHaveAttribute('aria-pressed', 'false');
    await w.getByRole('tab', { name: /^Finished 1/ }).click();
    await expect(w.locator('.rl-list li')).toHaveCount(1);
    await expect(w.locator('.rl-list li')).toContainText('Dune');
    await w.getByRole('button', { name: /^Dune: Finished/ }).click(); // → Planned: il voto si azzera
    await w.getByRole('tab', { name: /^Planned 2/ }).click();
    await expect(w.locator('.rl-stars')).toHaveCount(0);
  });

  test('generatore: password della lunghezza scelta, UUID, testo di prova', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Generator');
    await expect(w.locator('.gen-out')).toHaveText(/^.{16}$/);
    await w.getByLabel('Length').fill('24');
    await expect(w.locator('.gen-out')).toHaveText(/^.{24}$/);
    await w.getByRole('checkbox', { name: 'ABC', exact: true }).uncheck();
    await w.getByRole('checkbox', { name: '#$%', exact: true }).uncheck();
    await w.getByRole('checkbox', { name: '123', exact: true }).uncheck();
    await expect(w.locator('.gen-out')).toHaveText(/^[a-z]{24}$/);
    const before = await w.locator('.gen-out').textContent();
    await w.getByRole('button', { name: 'Generate again' }).click();
    await expect(w.locator('.gen-out')).not.toHaveText(before!);

    await w.getByRole('tab', { name: 'UUID' }).click();
    await expect(w.locator('.gen-out')).toHaveText(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    await w.getByRole('tab', { name: 'Lorem ipsum' }).click();
    await w.getByLabel('Words', { exact: true }).fill('12');
    await expect(w.locator('.gen-out')).toHaveText(/^([A-Za-z]+[ .]*){12}$/);
  });

  test('selettore colori: dal codice esadecimale a RGB e HSL, e i colori salvati', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Colour picker');
    await w.getByLabel('Hex code').fill('#ff8000');
    await expect(w.getByRole('button', { name: 'Copy RGB' })).toContainText('rgb(255, 128, 0)');
    await expect(w.getByRole('button', { name: 'Copy HSL' })).toContainText('hsl(30, 100%, 50%)');
    await w.getByLabel('Hex code').fill('0f0'); // anche la forma corta
    await expect(w.getByRole('button', { name: 'Copy HEX' })).toContainText('#00ff00');
    await w.getByRole('button', { name: 'Save', exact: true }).click();
    await w.getByLabel('Hex code').fill('#123456');
    await expect(w.getByRole('button', { name: 'Use #00ff00' })).toBeVisible();
    await w.getByRole('button', { name: 'Use #00ff00' }).click();
    await expect(w.getByRole('button', { name: 'Copy HEX' })).toContainText('#00ff00');

    await reload(page);
    await expect(widgets(page).first().getByRole('button', { name: 'Use #00ff00' })).toBeVisible();
  });

  test('contaparole: parole, caratteri, obiettivo', async ({ page }) => {
    await fresh(page);
    const w = await addWidget(page, 'Word counter');
    await w.getByLabel('Text', { exact: true }).fill('Ciao mondo! Come stai?');
    const stat = (name: string) => w.locator('.ts-grid div', { hasText: name }).locator('dd');
    await expect(stat('Words')).toHaveText('4');
    await expect(stat('Characters')).toHaveText('22');
    await expect(stat('Sentences')).toHaveText('2');
    await w.getByLabel('Goal (words)', { exact: true }).fill('10');
    await expect(w.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
    await expect(w.getByText('6 words to go')).toBeVisible();
  });
});
