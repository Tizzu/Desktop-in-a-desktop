import { expect, test, type Locator, type Page } from '@playwright/test';
import { addWidget, answer, appData, dragToolTo, openApp, readSaved, seed, widgetAt, widgets } from './helpers';

const reload = async (page: Page) => {
  await page.waitForTimeout(600); // autosave con debounce
  await page.reload();
  await page.locator('.drawer-item').first().waitFor();
};
const inkedPixels = (canvas: Locator) =>
  canvas.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] !== 0) n++;
    return n;
  });

/** Un pulsante della barra del Taccuino: se non è sulla prima riga apre prima la seconda («⋯»). */
async function fmtButton(w: Locator, name: string) {
  const b = w.getByRole('button', { name, exact: true });
  if ((await b.count()) === 0) {
    const more = w.getByRole('button', { name: 'More formatting', exact: true });
    if ((await more.getAttribute('aria-expanded')) !== 'true') await more.click();
  }
  return b;
}

test.describe('widget con orologio finto', () => {
  test('timer: avvia, mette in pausa, riprende e scade', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 9, 28, 10, 0, 0) });
    await openApp(page);
    const w = await addWidget(page, 'Timer');
    const time = w.locator('.timer-time');
    await expect(time).toHaveText('05:00');

    await w.getByRole('button', { name: 'Start' }).click();
    await page.clock.runFor(120_000);
    await expect(time).toHaveText(/^(03:00|02:5\d)$/);

    await w.getByRole('button', { name: 'Pause' }).click();
    const paused = await time.textContent();
    await page.clock.runFor(60_000);
    await expect(time).toHaveText(paused!); // in pausa il tempo non scorre

    await w.getByRole('button', { name: 'Resume' }).click();
    await page.clock.runFor(4 * 60_000);
    await expect(w.locator('.timer-note')).toHaveText('Time is up');
    await expect(time).toHaveText('00:00');
  });

  test('allo scoccare della mezzanotte acqua e obiettivo ripartono da zero', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 9, 28, 23, 59, 30) });
    await openApp(page);

    const water = await addWidget(page, 'Water', 300, 250);
    await water.getByRole('button', { name: '+ 250 ml' }).click();
    await expect(water.locator('.water-ml')).toContainText('250');

    const goal = await addWidget(page, 'Goal', 700, 250);
    await goal.getByPlaceholder('Type and press Enter…').fill('finire la relazione');
    await goal.getByPlaceholder('Type and press Enter…').press('Enter');
    await expect(goal.locator('.goal-text')).toContainText('finire la relazione');

    await page.clock.runFor(60_000); // ora sono le 00:00:30 del giorno dopo, senza toccare nulla
    await expect(water.locator('.water-ml')).toContainText(/^0/);
    await expect(water.locator('.water-day[title*=": 250 ml"]')).toHaveCount(1); // ieri è rimasto nello storico
    await expect(goal.locator('.goal-label')).toContainText('What is the most important thing today?');
    await expect(goal.locator('.goal-prev')).toContainText('finire la relazione');
  });
});

test.describe('widget', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    // Senza inclinazione casuale: i clic a una posizione precisa dentro un widget non dipendono dall'angolo.
    await seed(page, appData([], { tilt: false }));
  });

  test('post-it: il disegno a mano libera si salva, si annulla e si ritrova', async ({ page }) => {
    const w = await addWidget(page, 'Sticky note');
    await w.getByRole('button', { name: '✎ Draw' }).click();
    const canvas = w.locator('canvas.draw-layer');
    const b = (await canvas.boundingBox())!;
    await page.mouse.move(b.x + 30, b.y + 30);
    await page.mouse.down();
    await page.mouse.move(b.x + 150, b.y + 90, { steps: 12 });
    await page.mouse.up();
    expect(await inkedPixels(canvas)).toBeGreaterThan(50);

    await reload(page);
    const again = page.locator('.canvas .widget canvas.draw-layer');
    await expect.poll(() => inkedPixels(again)).toBeGreaterThan(50);

    await page.locator('.canvas .widget').first().getByRole('button', { name: 'Undo last stroke' }).click();
    await expect.poll(() => inkedPixels(again)).toBe(0);
  });

  test('da fare: aggiungere, spuntare, rimuovere i fatti, ritrovare', async ({ page }) => {
    const w = await addWidget(page, 'To do');
    const input = w.getByPlaceholder('Add and press Enter…');
    for (const t of ['latte', 'pane']) {
      await input.fill(t);
      await input.press('Enter');
    }
    await expect(w.locator('.todo-list li')).toHaveCount(2);
    await w.locator('.todo-list input[type=checkbox]').first().check();
    await expect(w.locator('.todo-foot')).toContainText('1 to do');
    await w.getByRole('button', { name: 'Remove done' }).click();
    await expect(w.locator('.todo-list li')).toHaveCount(1);

    await reload(page);
    await expect(page.locator('.canvas .widget .todo-list li span')).toHaveText(['pane']);
  });

  test('link rapidi: rifiuta indirizzi pericolosi e apre gli altri in una nuova scheda isolata', async ({ page }) => {
    const w = await addWidget(page, 'Quick links');
    const [name, url] = [w.getByPlaceholder('Name (optional)'), w.getByPlaceholder('example.com')];

    await url.fill('javascript:alert(1)');
    await w.getByRole('button', { name: 'Add' }).click();
    await expect(url).toHaveClass(/bad/);
    await expect(w.locator('.links li')).toHaveCount(0);

    await name.fill('Esempio');
    await url.fill('example.com');
    await w.getByRole('button', { name: 'Add' }).click();
    const link = w.locator('.links a');
    await expect(link).toHaveAttribute('href', 'https://example.com/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  });

  test('link rapidi: si riordinano trascinando la maniglia o con le frecce', async ({ page }) => {
    const w = await addWidget(page, 'Quick links');
    for (const n of ['uno', 'due', 'tre']) {
      await w.getByPlaceholder('Name (optional)').fill(n);
      await w.getByPlaceholder('example.com').fill(`${n}.com`);
      await w.getByRole('button', { name: 'Add' }).click();
    }
    await expect(w.locator('.links li')).toHaveCount(3);

    // Da tastiera: "uno" scende di una posizione.
    await w.getByRole('button', { name: 'Reorder uno' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(w.locator('.links li a')).toContainText(['due', 'uno', 'tre']);

    // Trascinando: "tre" va in cima.
    const grip = (await w.getByRole('button', { name: 'Reorder tre' }).boundingBox())!;
    const first = (await w.locator('.links li').first().boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x + 5, first.y + 2, { steps: 6 });
    await expect(w.locator('.links li.drop-before')).toHaveCount(1);
    await page.mouse.up();
    await expect(w.locator('.links li a')).toContainText(['tre', 'due', 'uno']);
  });

  test('da fare: un task si collega a un widget progresso che lo spunta al 100% e, chiuso, lo libera', async ({ page }) => {
    const todo = await addWidget(page, 'To do', 120, 200);
    await todo.getByPlaceholder('Add and press Enter…').fill('scrivere');
    await todo.getByPlaceholder('Add and press Enter…').press('Enter');

    // Senza conferma non succede nulla.
    await todo.locator('li').hover();
    await todo.getByRole('button', { name: 'Track scrivere with a progress widget' }).click();
    await answer(page, false);
    await expect(page.locator('.canvas .widget')).toHaveCount(1);

    await todo.locator('li').hover();
    await todo.getByRole('button', { name: 'Track scrivere with a progress widget' }).click();
    await answer(page, true);
    const progress = page.locator('.canvas .widget', { has: page.locator('.prog') });
    await expect(progress).toHaveCount(1);
    await expect(progress.getByLabel('Title')).toHaveValue('scrivere');
    await expect(todo.getByRole('img', { name: 'Linked to a progress widget' })).toBeVisible();
    await expect(todo.locator('li input[type=checkbox]')).toBeDisabled();

    await progress.getByLabel('set').fill('100');
    await expect(todo.locator('li input[type=checkbox]')).toBeChecked();
    await progress.getByLabel('set').fill('40');
    await expect(todo.locator('li input[type=checkbox]')).not.toBeChecked();

    await progress.getByLabel('Remove widget').click();
    await expect(todo.locator('li input[type=checkbox]')).toBeEnabled();
    await expect(todo.getByRole('img', { name: 'Linked to a progress widget' })).toHaveCount(0);
  });

  test('tavolozza: sta dentro il suo widget (le classi della palette dei comandi non la toccano) e si rimuove', async ({ page }) => {
    const w = await addWidget(page, 'Palette');
    const body = (await w.locator('.widget-body').boundingBox())!;
    const pal = (await w.locator('.palette').boundingBox())!;
    expect(pal.x).toBeGreaterThanOrEqual(body.x - 1);
    expect(pal.y).toBeGreaterThanOrEqual(body.y - 1);
    expect(pal.x + pal.width).toBeLessThanOrEqual(body.x + body.width + 1);
    expect(pal.height).toBeLessThanOrEqual(body.height + 1);
    await expect(w.locator('.swatch').first()).toBeVisible();
    await w.getByRole('button', { name: 'New palette' }).click();
    await w.getByLabel('Remove widget').click();
    await expect(widgets(page)).toHaveCount(0);
  });

  test('nessun widget disegna elementi a posizione fissa dentro il proprio corpo (una regola CSS non deve coprire la pagina)', async ({ page }) => {
    test.setTimeout(120_000);
    await openApp(page);
    await seed(page, appData([], { tilt: false }));
    const labels = await page.locator('.drawer-item').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
    expect(labels.length).toBeGreaterThan(40);
    for (const [i, label] of labels.entries()) await dragToolTo(page, label, 300 + (i % 7) * 60, 220 + (i % 5) * 40);
    await expect(widgets(page)).toHaveCount(labels.length);
    const offenders = await page.evaluate(() =>
      [...document.querySelectorAll('.canvas .widget')].flatMap((w) =>
        [...w.querySelectorAll('.widget-body *')].filter((el) => getComputedStyle(el).position === 'fixed').map((el) => `${w.getAttribute('data-id')}: ${el.className}`)));
    expect(offenders).toEqual([]);
    // E ogni widget ha un corpo visibile, grande quanto il suo riquadro (non coperto né ridotto a niente).
    const boxes = await widgets(page).evaluateAll((els) => els.map((e) => { const b = e.querySelector('.widget-body')!.getBoundingClientRect(); return b.width * b.height; }));
    expect(boxes.every((a) => a > 1000)).toBe(true);
  });

  test('taccuino: le caselle spuntate in lettura aggiornano il testo', async ({ page }) => {
    const w = await addWidget(page, 'Notebook');
    await w.locator('textarea').fill('# Spesa\n- [ ] uno\n- [ ] due');
    await w.getByRole('button', { name: 'Read' }).click();
    await expect(w.locator('h1')).toHaveText('Spesa');
    await w.locator('.md-item input[type=checkbox]').first().check();
    await w.getByRole('button', { name: 'Write' }).click();
    await expect(w.locator('textarea')).toHaveValue('# Spesa\n- [x] uno\n- [ ] due');
  });

  test('taccuino: i pulsanti per citazione, numeri, link, codice e linea si vedono in lettura', async ({ page }) => {
    const w = await addWidget(page, 'Notebook');
    const area = w.locator('textarea');
    await area.fill('uno\ndue');
    await area.press('Control+A');
    await (await fmtButton(w, 'Numbered list')).click();
    await expect(area).toHaveValue('1. uno\n2. due');
    await area.press('Control+A');
    await (await fmtButton(w, 'Quote')).click();
    await expect(area).toHaveValue('> uno\n> due');
    await area.press('Control+A');
    await (await fmtButton(w, 'Code block')).click();
    await expect(area).toHaveValue('```\n> uno\n> due\n```');
    await area.press('Control+End');
    await (await fmtButton(w, 'Divider')).click();
    await area.fill('vai al sito');
    await area.press('Control+A');
    await (await fmtButton(w, 'Link')).click();
    await expect(area).toHaveValue('[vai al sito](https://)');
    await area.fill('[sito](https://example.com)\n\n---\n\n> citato\n\n```\ncodice\n```');
    await w.getByRole('button', { name: 'Read' }).click();
    await expect(w.locator('.md a')).toHaveAttribute('href', 'https://example.com');
    await expect(w.locator('.md hr')).toHaveCount(1);
    await expect(w.locator('.md blockquote')).toHaveText('citato');
    await expect(w.locator('.md pre')).toHaveText('codice');
  });

  test('taccuino: Tab e i pulsanti fanno rientrare gli elenchi, e in lettura si vedono annidati', async ({ page }) => {
    const w = await addWidget(page, 'Notebook');
    const area = w.locator('textarea');
    await area.fill('- uno\n- due\n- tre');
    await area.click();
    await area.press('Control+Home');
    await area.press('ArrowDown');
    await area.press('Tab');
    await expect(area).toHaveValue('- uno\n  - due\n- tre');
    await area.press('Shift+Tab');
    await expect(area).toHaveValue('- uno\n- due\n- tre');
    await area.press('Tab');
    await (await fmtButton(w, 'Indent')).click();
    await expect(area).toHaveValue('- uno\n    - due\n- tre');
    await (await fmtButton(w, 'Outdent')).click();
    await expect(area).toHaveValue('- uno\n  - due\n- tre');
    // Su una riga che non è un elenco Tab non è intercettato: la riga di testo resta com'è.
    await area.fill('testo');
    await area.press('Tab');
    await expect(area).toHaveValue('testo');
    await area.fill('- uno\n  - due');
    await w.getByRole('button', { name: 'Read' }).click();
    const items = w.locator('.md-item');
    const pad = await items.evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).paddingLeft)));
    expect(pad[1]!).toBeGreaterThan(pad[0]!);
  });

  test('to-do: riordino e rientro da tastiera e col trascinamento, voci fatte e sotto-liste', async ({ page }) => {
    const w = await addWidget(page, 'To do');
    const rows = w.locator('.todo-list li');
    const texts = () => rows.evaluateAll((els) => els.map((e) => e.querySelector('span')!.textContent));
    const pad = () => rows.evaluateAll((els) => els.map((e) => Math.round(parseFloat(getComputedStyle(e).paddingLeft))));
    const input = w.getByPlaceholder('Add and press Enter…');
    for (const t of ['uno', 'due', 'tre']) { await input.fill(t); await input.press('Enter'); }

    // Da tastiera sulla maniglia: su, poi a destra (rientro sotto «uno»)
    await w.getByRole('button', { name: 'Move tre' }).focus();
    await page.keyboard.press('ArrowUp');
    expect(await texts()).toEqual(['uno', 'tre', 'due']);
    await expect(w.getByRole('button', { name: 'Move tre' })).toBeFocused(); // il focus resta sulla voce spostata
    await page.keyboard.press('ArrowRight');
    expect(await pad()).toEqual([0, 18, 0]);
    await page.keyboard.press('ArrowRight'); // oltre un livello sotto la voce sopra non si va
    expect(await pad()).toEqual([0, 18, 0]);

    // Trascinando «due» sopra «uno»: va in cima
    const grip = (await w.getByRole('button', { name: 'Move due' }).boundingBox())!;
    const first = (await rows.first().boundingBox())!;
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(grip.x + grip.width / 2, first.y + 2, { steps: 6 });
    await page.mouse.up();
    expect(await texts()).toEqual(['due', 'uno', 'tre']);
    expect(await pad()).toEqual([0, 0, 18]);

    // «uno» ha una sotto-voce: cancellarlo chiede conferma e toglie anche «tre»
    await w.getByRole('button', { name: 'Delete' }).nth(1).click({ force: true });
    await answer(page, false);
    expect(await texts()).toEqual(['due', 'uno', 'tre']);
    // «uno» fatta ma «tre» sotto di lei no: niente da togliere, quindi il pulsante non c'è
    await rows.nth(1).locator('input[type=checkbox]').check();
    await expect(w.getByRole('button', { name: 'Remove done' })).toHaveCount(0);
    // Fatta anche «tre»: si toglie tutto il gruppo, e «due» resta
    await rows.nth(2).locator('input[type=checkbox]').check();
    await w.getByRole('button', { name: 'Remove done' }).click();
    expect(await texts()).toEqual(['due']);
  });

  test('taccuino: la barra sta su una riga e il resto va sotto «⋯», che sparisce se il widget è largo', async ({ page }) => {
    await openApp(page);
    await seed(page, appData([
      { ...widgetAt('stretto', 'notebook', -130, -230, { text: '', preview: false }), w: 260, h: 260 },
      { ...widgetAt('largo', 'notebook', -320, 100, { text: '', preview: false }), w: 640, h: 240 },
    ], { tilt: false }));
    const narrow = widgets(page).nth(0), wide = widgets(page).nth(1);
    const bar = (w: Locator) => w.locator('.notebook-bar');
    // Stretto: la barra non va a capo (resta alta come una riga) e c'è «⋯» con il resto sotto
    const more = narrow.getByRole('button', { name: 'More formatting', exact: true });
    await expect(more).toBeVisible();
    expect((await bar(narrow).boundingBox())!.height).toBeLessThan(50);
    await expect(narrow.getByRole('button', { name: 'Bold', exact: true })).toBeVisible();
    await expect(narrow.getByRole('button', { name: 'Divider', exact: true })).toHaveCount(0);
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(narrow.getByRole('button', { name: 'Divider', exact: true })).toBeVisible();
    await more.click();
    await expect(narrow.getByRole('button', { name: 'Divider', exact: true })).toHaveCount(0);
    // Largo: ci sono tutti i pulsanti in prima riga e niente «⋯»
    await expect(wide.getByRole('button', { name: 'More formatting', exact: true })).toHaveCount(0);
    await expect(wide.getByRole('button', { name: 'Divider', exact: true })).toBeVisible();
    expect((await bar(wide).boundingBox())!.height).toBeLessThan(50);
  });

  test('disegno: un colore a piacere dal selettore, sul post-it e sulla lavagna', async ({ page }) => {
    const strokeColors = async (type: string) => {
      await page.waitForTimeout(700); // il salvataggio è con un breve ritardo
      const w = (await readSaved(page)).workspaces[0].widgets.find((x: { type: string }) => x.type === type);
      return (w.state.strokes as { c: string }[]).map((s) => s.c);
    };
    const scribble = async (w: Locator) => {
      const b = (await w.locator('.draw-layer').boundingBox())!;
      await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.3);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.5, { steps: 4 });
      await page.mouse.up();
    };

    const note = await addWidget(page, 'Sticky note', 300, 250);
    await note.getByRole('button', { name: '✎ Draw' }).click();
    const picker = note.getByLabel('Custom colour');
    await picker.fill('#ff00aa');
    await expect(note.locator('.dot.custom')).toHaveClass(/\bon\b/);
    await scribble(note);
    await note.getByRole('button', { name: 'Colour #c0392b' }).click(); // un colore pronto: il pallino personalizzato si spegne
    await expect(note.locator('.dot.custom')).not.toHaveClass(/\bon\b/);
    await scribble(note);
    expect(await strokeColors('postit')).toEqual(['#ff00aa', '#c0392b']);

    const board = await addWidget(page, 'Blackboard', 700, 250);
    await board.getByLabel('Custom colour').fill('#12ab34');
    await scribble(board);
    await board.getByRole('button', { name: 'Eraser' }).click();
    await expect(board.locator('.dot.custom')).not.toHaveClass(/\bon\b/); // con la gomma non è lui il colore in uso
    await board.getByLabel('Custom colour').fill('#2F4A3C'); // identico al colore della lavagna: non deve diventare una gomma
    await expect(board.getByRole('button', { name: 'Eraser' })).not.toHaveClass(/\bon\b/);
    await scribble(board);
    const colors = await strokeColors('sketch');
    expect(colors[0]).toBe('#12ab34');
    expect(colors[1]).not.toBe('#2f4a3c');
  });

  test('post-it stretto: i pallini dei colori restano tondi (16 px) e la barra va a capo dentro la nota', async ({ page }) => {
    await openApp(page);
    await seed(page, appData([
      { ...widgetAt('stretta', 'postit', -480, -200, { text: '', strokes: [], mode: 'draw' }), w: 130, h: 180 },
      { ...widgetAt('media', 'postit', -300, -200, { text: '', strokes: [], mode: 'draw' }), w: 200, h: 180 },
    ], { tilt: false }));
    for (let i = 0; i < 2; i++) {
      const w = widgets(page).nth(i);
      const box = (await w.boundingBox())!;
      const dots = w.locator('.postit-tools .dot');
      expect(await dots.count()).toBe(5); // quattro colori e quello a piacere
      for (const d of await dots.all()) {
        const b = (await d.boundingBox())!;
        expect(Math.round(b.width)).toBe(16);
        expect(Math.round(b.height)).toBe(16);
        expect(b.x).toBeGreaterThanOrEqual(box.x); // dentro la nota, anche stretta
        expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width);
      }
      for (const c of await w.locator('.postit-tools > *').all()) {
        const b = (await c.boundingBox())!;
        expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
      }
    }
  });

  test('progresso: barra a mano, poi calcolata dai sotto-task', async ({ page }) => {
    const w = await addWidget(page, 'Progress');
    const pct = w.locator('.prog-pct');
    const bar = w.locator('.prog-bar');
    const width = (await bar.boundingBox())!.width;
    await bar.click({ position: { x: width * 0.25, y: 6 } });
    await expect(pct).toContainText('25');
    await w.getByRole('button', { name: '+10%' }).click();
    await expect(pct).toContainText('35');

    await w.getByRole('radio', { name: 'Subtasks' }).click();
    const input = w.getByPlaceholder('Add a subtask…');
    for (const t of ['uno', 'due']) {
      await input.fill(t);
      await input.press('Enter');
    }
    await expect(pct).toContainText('0');
    await w.locator('.prog-tasks input[type=checkbox]').first().check();
    await expect(pct).toContainText('50');
    await w.getByRole('radio', { name: 'Manual' }).click();
    await expect(pct).toContainText('35'); // il valore a mano non si è perso
  });

  test('acqua: somma, toglie senza scendere sotto zero e si ritrova', async ({ page }) => {
    const w = await addWidget(page, 'Water');
    const ml = w.locator('.water-ml');
    await w.getByRole('button', { name: '+ 250 ml' }).click();
    await w.getByRole('button', { name: '+500' }).click();
    await expect(ml).toContainText('750');
    for (let i = 0; i < 5; i++) await w.getByRole('button', { name: 'Remove 250 ml' }).click({ force: true });
    await expect(ml).toContainText(/^0/);
    await w.getByRole('button', { name: '+ 250 ml' }).click();

    await reload(page);
    await expect(page.locator('.canvas .widget .water-ml')).toContainText('250');
  });

  test('immagine: il file viene ridotto e salvato nel widget', async ({ page }) => {
    const w = await addWidget(page, 'Image');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await w.locator('input[type=file]').setInputFiles({ name: 'rosso.png', mimeType: 'image/png', buffer: png });
    await expect(w.locator('img')).toHaveAttribute('src', /^data:image\/webp/);

    await reload(page);
    await expect(page.locator('.canvas .widget img')).toHaveAttribute('src', /^data:image\/webp/);
    // Un file che non è un'immagine viene ignorato.
    await page.locator('.canvas .widget').first().getByRole('button', { name: 'Remove', exact: true }).click();
    await page.locator('.canvas .widget input[type=file]').setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('ciao') });
    await expect(page.locator('.canvas .widget img')).toHaveCount(0);
  });

  test('abitudini, contatore, calendario e bolle conservano lo stato', async ({ page }) => {
    const habits = await addWidget(page, 'Habits', 100, 180);
    await habits.getByRole('button', { name: /Drink water \d{4}-\d{2}-\d{2}/ }).last().click(); // oggi è l'ultima colonna
    await expect(habits.locator('.habit-cell.on')).toHaveCount(1);

    const counter = await addWidget(page, 'Counter', 480, 180);
    for (let i = 0; i < 3; i++) await counter.getByRole('button', { name: 'Increase' }).click();
    await expect(counter.locator('.counter-value')).toContainText('3');

    const calendar = await addWidget(page, 'Calendar', 740, 180);
    await calendar.locator('.cal-day', { hasText: /^15$/ }).click();
    await expect(calendar.locator('.cal-day.marked')).toHaveCount(1);

    const bubbles = await addWidget(page, 'Bubbles', 100, 400);
    await bubbles.getByRole('button', { name: 'Pop the bubble' }).first().click();
    await expect(bubbles.locator('.todo-foot')).toContainText('47 left');

    await reload(page);
    const all = page.locator('.canvas .widget');
    await expect(all.locator('.habit-cell.on')).toHaveCount(1);
    await expect(all.locator('.counter-value')).toContainText('3');
    await expect(all.locator('.cal-day.marked')).toHaveCount(1);
    await expect(all.locator('.bubble.popped')).toHaveCount(1);
  });

  test('dadi: il lancio usa il generatore casuale e mostra il totale', async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0.5; });
    await page.reload();
    await page.locator('.drawer-item').first().waitFor();
    const w = await addWidget(page, 'Dice');
    await w.getByRole('button', { name: 'Roll', exact: true }).click();
    await expect(w.locator('.die')).toHaveText(['4', '4']); // 1 + floor(0.5 * 6), per due dadi
    await expect(w).toContainText('Total 8');
  });
});
