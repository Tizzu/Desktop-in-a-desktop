/** Novità di ogni versione, dalla più recente. I testi sono in inglese e passano da `t()` (traduzioni in i18n.it.ts). */
export interface Release { version: string; items: string[]; /** Novità da mettere in risalto, in un riquadro sopra l'elenco. */ highlight?: string }

export const CHANGELOG: Release[] = [
  {
    version: '0.9.0',
    highlight: 'New: festive themes! They are off by default. Turn them on in Settings → Appearance to dress your desk for Halloween, the winter holidays, New Year, Valentine\'s Day and the summer holidays: the festive colours go on top of your current theme and only last for the days of the festival, and a gentle animation can fall behind your widgets. Colours and animation are separate (keep one without the other), and every festival can be switched off.',
    items: [
      'To do: reorder items by dragging the ⋮⋮ handle (or with the arrow keys on it), and indent them into up to three levels of sub-items; Remove done only takes away items whose sub-items are all done',
      'Snippets: mark an entry as Private, so its text shows as dots in the list (a click still copies it, and it stays out of the search)',
      'Sticky note and Blackboard: pick any colour for your drawing with the new rainbow dot, besides the ready-made ones',
      'World clock: about 70 cities (in alphabetical order) and a Custom… option to add any place by name and offset from UTC; the meeting planner legend now marks working hours with the same ● dot as the times, whatever the theme',
      'Clock: choose a style (digital, analog, both or binary), with seconds, date and 12/24-hour time, from the ⚙ that appears when you hover the clock',
      'Notebook: new toolbar buttons for numbered lists, quotes, links, code blocks and dividers, plus nested lists (Tab and Shift+Tab, or the indent buttons), all shown when you switch to Read. The toolbar now stays on one row, and what does not fit opens under a ⋯ button',
    ],
  },
  {
    version: '0.8.1',
    items: [
      'Nothing you will notice this time. Under the hood, the extension is now set up for translation: its name and description follow your browser language (English or Italian)',
    ],
  },
  {
    version: '0.8.0',
    items: [
      'Widget visibility (Settings): hide the widgets you never use from the drawers and the command palette, one by one or a whole category; the ones already on your desk stay',
      'New widgets: Table (sums and averages), Workout (sets, reps and rest timer), Value tracker (a number a day, with a chart), Reading list, Generator (passwords, UUIDs, placeholder text), Colour picker and Word counter',
      'Calculator: scientific and programmer modes, plus percentages, discounts and tips',
      'To-do: a Reusable option that unticks everything to start over (shopping, packing, checks)',
      'Countdown: repeat a date every week, month or year (birthdays, bills…)',
      'World clock: a meeting planner, to see what time it will be elsewhere when it is a given time here',
      'Board: a priority matrix view (important / urgent) next to the columns',
      'A shorter, refreshed quick tour that covers what is new since the first version',
    ],
  },
  {
    version: '0.7.1',
    items: [
      'Fixed the Palette widget, which showed up broken and could not be removed',
    ],
  },
  {
    version: '0.7.0',
    items: [
      'Reorder the links in Quick links: drag the ⋮⋮ grip, or use the arrow keys on it',
      'Link a to-do task to a Progress widget (the 📈 that appears on hover): it opens beside the list, and the task ticks itself when the progress reaches 100%',
      'Undo and redo for the desk (Ctrl+Z / Ctrl+Shift+Z): moving, adding, removing, duplicating, sticking… and a "Widget removed · Undo" notice',
      'Recently removed: the last 10 widgets you removed wait in Settings → Data, with their content, ready to be restored',
      'A ⋯ menu on every widget: duplicate it, colour its title bar, send it to another space, or select it to move several together',
      'Select several widgets (Ctrl+click their title bars) and drag one of them: they all move together',
      'Command palette (Ctrl+Shift+K, configurable): find a widget by its text in any space, add a tool, switch space, undo or redo',
      'The search bar does more: as you type it also offers the results of the command palette (widgets, spaces, commands, tools to add) under the web search; the arrow keys choose, Enter still searches the web',
      'Alt+1…9 switches space. Hover the ＋ to create a blank space or one from a template (Study day, Planning, Wellbeing, Deep focus): you can delete templates (the default ones come back from Settings → Data) and save the current space as your own template',
    ],
  },
  {
    version: '0.6.0',
    items: [
      'Focus timer: a Start over button, and the sessions count starts over every day (optional)',
      'Widgets that are stuck together stay stuck when you resize one of them, and containers stacked under one another push the others down when they open',
      'Hold Shift while dragging a stuck widget to slide it along its edge and line it up with its neighbour',
      'Added an option to enable automatic privacy mode when a space is selected: turn it on from the ⚙ next to the space name',
    ],
  },
  {
    version: '0.5.0',
    items: [
      'A new Settings window with categories',
      'Tilt is now a slider, and each space can set its own tilt and search bar from the ⚙ next to its name',
      'Tilt a widget by hand with the small tab at its bottom-left corner, or shuffle all the angles of a space',
      'Pin widgets to keep them in place and size, or lock the layout of a whole space (nothing moves, nothing gets added)',
      'Privacy mode: blur the whole page with one key or the eye button, with a notice in the centre or a discreet one in the corner, and optional automatic hiding',
      'The changelog shows only what is new since your last visit; older versions are one click away',
    ],
  },
  {
    version: '0.4.0',
    items: [
      'Changelog like this one after each update; reopen it from Settings, under About',
      'Focus timer is now customisable: minutes for each phase, number of sessions, and optional auto-start',
      'Calm bell sounds when timers end (can be turned off in Settings)',
      'Board cards can be dragged between columns and reordered',
      'Day streak: fixed "Days…" label, and you can start counting from any number',
      'A warning before removing a diary, tracker or counter that already holds entries',
      'Fix: widgets no longer overlap their title bar when they are very short',
    ],
  },
  {
    version: '0.3.0',
    items: [
      'A short guided tour on first run, replayable from Settings',
      'New Snippets widget: keep text you paste often and copy it with one click',
      'Countdown has a new "Time left" view: how much of the day, week, month and year has passed',
      'Notebook has a formatting toolbar; the agenda covers 24 hours in half-hour slots; dice have a coin',
      'Containers can be renamed, and Label and Container live in a new Layout category',
      'You can choose your own search shortcut in Settings',
      'Fixes: 2048 swipes, rain and fireplace resizing, tools in the slanted drawer',
      'Renamed Wheel of fortune to Lucky wheel and Pomodoro to Focus timer; the Frame widget is gone',
    ],
  },
  {
    version: '0.2.0',
    items: [
      'Widgets snap together by their edges and move as one',
      'Container widget that holds other widgets',
      'Positions are measured from the centre of the page, so resizing the window no longer needs scrolling',
      'Export and import everything as a file or as copy-paste text',
    ],
  },
];
