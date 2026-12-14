# Clack

A small, quiet typing speed test. Six pages of plain HTML, CSS and JavaScript — no frameworks, no build step, no tracking. Everything runs in your browser and your results never leave it.

## Pages

| Page | What it does |
| --- | --- |
| **Test** (`index.html`) | Timed (15 / 30 / 60 / 120 s) or word-count (10 / 25 / 50 / 100) tests, live speed, and a summary of your recent typing |
| **Results** (`results.html`) | WPM, accuracy, raw speed, consistency and a per-second chart of your last test |
| **Stats** (`stats.html`) | Totals, averages, personal bests per mode, a progress chart and your recent tests |
| **Learn** (`learn.html`) | Touch typing basics: posture, home row, a colour-coded finger map and how scoring works |
| **Settings** (`settings.html`) | Light / dark theme, text size for the whole site, and key sounds |
| **Privacy** (`privacy.html`) | What is stored, what never is, and a button to delete your results |

## Features

- Start typing straight away — any key or click focuses the test
- Words stay the same until you ask for **new words**, so you can practise one set
- <kbd>Esc</kbd> starts over with the same words
- Smooth caret, mistakes marked as you type, backspace into a wrong word to fix it
- Home-row practice mode from the Learn page
- Real Cherry MX Red switch recordings for key sounds (on by default)
- One text-size setting scales every page through a single CSS variable
- Respects `prefers-reduced-motion`

## Running it

No install needed. Open `index.html` in a browser.

If you'd rather serve it:

```sh
python3 -m http.server
```

then visit <http://localhost:8000>.

## Project layout

```
index.html  results.html  stats.html  learn.html  settings.html  privacy.html
css/base.css       colour tokens for both themes, layout and shared components
css/<page>.css     styles for each page (test, results, stats, learn, settings, privacy)
js/common.js       storage, settings, shared helpers, key sounds
js/test.js         the typing test
js/words.js        word lists
js/chart.js        small SVG line chart used by results and stats
js/results.js      results page
js/stats.js        stats page
js/settings.js     settings page
js/privacy.js      delete-my-data button
fonts/             self-hosted Lexend and JetBrains Mono
sounds/            key sound clips
```

## Data

Results, settings and the current word list live in `localStorage` under `clack.*` keys. Nothing is sent anywhere. Deleting your data on the Privacy page removes your results and keeps your settings.

## Credits

- Key sounds from [Mechvibes](https://mechvibes.com) (Cherry MX Red ABS pack), CC BY 4.0
- [Lexend](https://www.lexend.com) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), both under the SIL Open Font License 1.1
