const CHART_LIMIT = 50;
const RECENT_LIMIT = 8;
const BEST_ORDER = [
  ["time", 15],
  ["time", 30],
  ["time", 60],
  ["time", 120],
  ["words", 10],
  ["words", 25],
  ["words", 50],
  ["words", 100],
];

const results = getResults();

function setText(id, value) {
  document.querySelector(`#${id}`).textContent = value;
}

function createRow(cells) {
  const row = document.createElement("tr");

  for (const cell of cells) {
    const td = document.createElement("td");
    td.textContent = cell;
    row.append(td);
  }

  return row;
}

function formatDuration(seconds) {
  if (seconds < 60) return `${Math.round(seconds)} s`;

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;

  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// Cards

function showCards() {
  const speeds = results.map((result) => result.wpm);
  const lastTen = speeds.slice(-10);
  const best = bestOf(results);
  const typingTime = results.reduce((sum, result) => sum + (result.seconds ?? 0), 0);

  setText("total-tests", results.length);
  setText("total-time", `${formatDuration(typingTime)} of typing`);

  setText("average-wpm", Math.round(average(speeds)));
  setText("recent-wpm", `last ${lastTen.length}: ${Math.round(average(lastTen))} wpm`);

  setText("best-wpm", best.wpm);
  setText("best-detail", `${formatMode(best)} · ${formatShortDate(best.date)}`);

  setText("average-accuracy", `${Math.round(average(results.map((result) => result.accuracy)))}%`);
}

// Tables

function showBests() {
  const rows = [];

  for (const [mode, length] of BEST_ORDER) {
    const matching = results.filter((result) => result.mode === mode && result.length === length);
    if (matching.length === 0) continue;

    const best = bestOf(matching);
    rows.push(createRow([formatMode(best), best.wpm, `${best.accuracy}%`]));
  }

  document.querySelector("#bests").replaceChildren(...rows);
}

function showRecent() {
  const recent = results.slice(-RECENT_LIMIT).reverse();
  const rows = recent.map((result) =>
    createRow([formatShortDate(result.date), formatMode(result), result.wpm, `${result.accuracy}%`]),
  );

  document.querySelector("#recent").replaceChildren(...rows);
}

// Chart

function showChart() {
  const chart = document.querySelector("#chart");
  const data = results.slice(-CHART_LIMIT);
  const xs = data.map((result, i) => i);

  setText("chart-range", data.length === 1 ? "Your first test" : `Last ${data.length} tests`);

  function draw() {
    drawLineChart(chart, {
      xs,
      ticks: [
        { value: 0, label: formatShortDate(data[0].date) },
        { value: xs.at(-1), label: formatShortDate(data.at(-1).date) },
      ].slice(0, data.length === 1 ? 1 : 2),
      label: `Words per minute over your last ${data.length} tests`,
      series: [{ className: "is-wpm", values: data.map((result) => result.wpm) }],
      describe(i) {
        const result = data[i];
        return `${result.wpm} wpm · ${result.accuracy}% · ${formatMode(result)} · ${formatShortDate(result.date)}`;
      },
    });
  }

  watchChart(chart, draw);
}

if (results.length === 0) {
  document.querySelector("#empty").hidden = false;
} else {
  document.querySelector("#stats").hidden = false;

  showCards();
  showChart();
  showBests();
  showRecent();
}
