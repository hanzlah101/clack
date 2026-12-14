const SECOND_STEPS = [1, 2, 5, 10, 15, 20, 30, 60];
const MAX_TICKS = 6;

const results = getResults();
const result = results.at(-1);

function isPersonalBest(latest) {
  const sameTest = results.filter(
    (item) => item.mode === latest.mode && item.length === latest.length,
  );

  if (sameTest.length < 2) return false;

  return sameTest.every((item) => item === latest || item.wpm < latest.wpm);
}

function formatSeconds(seconds) {
  return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)}s`;
}

function secondTicks(xs) {
  const first = xs[0];
  const last = xs.at(-1);
  const step = SECOND_STEPS.find((value) => last / value <= MAX_TICKS) ?? SECOND_STEPS.at(-1);
  const ticks = [{ value: first, label: formatSeconds(first) }];

  for (let value = step; value < last - step / 2; value += step) {
    if (value > first + step / 2) ticks.push({ value, label: formatSeconds(value) });
  }

  if (last !== first) ticks.push({ value: last, label: formatSeconds(last) });

  return ticks;
}

function showChart(timeline) {
  const chart = document.querySelector("#chart");
  const xs = timeline.map((sample) => sample.second);

  function draw() {
    drawLineChart(chart, {
      xs,
      ticks: secondTicks(xs),
      label: "Words per minute for each second of the test",
      series: [
        { className: "is-wpm", values: timeline.map((sample) => sample.wpm) },
        { className: "is-raw", values: timeline.map((sample) => sample.raw) },
      ],
      describe(i) {
        const sample = timeline[i];
        const errors = sample.errors === 1 ? "1 error" : `${sample.errors} errors`;
        return `${formatSeconds(sample.second)} · ${sample.wpm} wpm · ${sample.raw} raw · ${errors}`;
      },
    });
  }

  watchChart(chart, draw);
}

function showResult(latest) {
  const modeName = latest.mode === "time" ? "Time" : "Words";
  const characters = latest.characters
    ? `${latest.characters.correct}/${latest.characters.wrong}`
    : "–";

  const fields = {
    details: `${modeName} ${formatMode(latest)} · ${formatDate(latest.date)}`,
    wpm: latest.wpm,
    accuracy: `${latest.accuracy}%`,
    raw: latest.raw,
    characters,
    consistency: `${latest.consistency}%`,
    time: formatSeconds(latest.seconds),
  };

  for (const [name, value] of Object.entries(fields)) {
    document.querySelector(`[data-field="${name}"]`).textContent = value;
  }

  document.querySelector("#best").hidden = !isPersonalBest(latest);
  document.querySelector("#result").hidden = false;

  if (latest.timeline?.length > 1) {
    showChart(latest.timeline);
  } else {
    document.querySelector("#chart-panel").hidden = true;
  }
}

if (result) {
  showResult(result);
} else {
  document.querySelector("#empty").hidden = false;
}
