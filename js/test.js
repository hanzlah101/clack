const LENGTHS = {
  time: [15, 30, 60, 120],
  words: [10, 25, 50, 100],
};

const DEFAULT_LENGTHS = {
  time: 30,
  words: 25,
};

const WORD_BATCH = 60;
const POOL_SIZE = 120;
const WORDS_AHEAD = 30;
const MAX_EXTRA_LETTERS = 8;
const IDLE_DELAY = 600; // ms
const MIN_PARTIAL_SECOND = 0.2;
const PRACTICE_LENGTH = 25;
const BLOCKED_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
const INTERACTIVE = "a, button, select, input, label";

const modeBar = document.querySelector("#mode-bar");
const lengthGroup = document.querySelector("#length-group");
const live = document.querySelector("#live");
const typing = document.querySelector("#typing");
const input = document.querySelector("#input");
const lines = document.querySelector("#lines");
const caret = document.querySelector("#caret");
const newWordsButton = document.querySelector("#new-words");

const settings = getSettings();

const state = {
  mode: settings.mode,
  length: settings.length,
  words: [],
  typed: [],
  index: 0,
  startedAt: null,
  timer: 0,
  finished: false,
  correctKeys: 0,
  wrongKeys: 0,
  secondKeys: 0,
  secondErrors: 0,
  timeline: [],
};

let pool = [];
let wordElements = [];
let idleTimer = 0;

// Words

function pickWords(count, previous, list = WORDS) {
  const picked = [];
  let last = previous;

  while (picked.length < count) {
    const word = list[Math.floor(Math.random() * list.length)];
    if (word === last) continue;

    picked.push(word);
    last = word;
  }

  return picked;
}

function savePool(words) {
  pool = words;
  writeStorage(STORAGE_KEYS.words, pool);
}

function loadPool(fresh) {
  const saved = readStorage(STORAGE_KEYS.words, []);
  const isValid = Array.isArray(saved) && saved.length >= POOL_SIZE;

  if (fresh || !isValid) {
    savePool(pickWords(POOL_SIZE));
  } else {
    pool = saved;
  }
}

function poolWords() {
  return state.mode === "time" ? [...pool] : pool.slice(0, state.length);
}

function createWordElement() {
  const element = document.createElement("span");
  element.className = "word";
  return element;
}

function renderWord(i) {
  const word = state.words[i];
  const typed = state.typed[i] ?? "";
  const total = Math.max(word.length, typed.length);
  const letters = [];

  for (let p = 0; p < total; p++) {
    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = p < word.length ? word[p] : typed[p];

    if (p >= word.length) {
      letter.classList.add("extra");
    } else if (p < typed.length) {
      letter.classList.add(typed[p] === word[p] ? "correct" : "wrong");
    }

    letters.push(letter);
  }

  wordElements[i].replaceChildren(...letters);
}

function renderWords() {
  wordElements = state.words.map(createWordElement);
  lines.replaceChildren(...wordElements, caret);

  for (let i = 0; i < state.words.length; i++) {
    renderWord(i);
  }

  placeCaret(true);
}

function addMoreWords() {
  if (state.mode !== "time") return;
  if (state.words.length - state.index > WORDS_AHEAD) return;

  const start = state.words.length;

  if (pool.length < start + WORD_BATCH) {
    savePool([...pool, ...pickWords(WORD_BATCH, pool.at(-1))]);
  }

  state.words.push(...pool.slice(start, start + WORD_BATCH));

  for (let i = start; i < state.words.length; i++) {
    const element = createWordElement();
    wordElements.push(element);
    caret.before(element);
    renderWord(i);
  }
}

// Caret and lines

function placeCaret(instant = false) {
  const word = wordElements[state.index];
  const typedLength = (state.typed[state.index] ?? "").length;
  const target = word.children[typedLength];
  const last = word.lastElementChild;

  const left = target ? target.offsetLeft : last.offsetLeft + last.offsetWidth;
  const top = word.offsetTop;

  caret.classList.toggle("is-instant", instant);
  caret.style.transform = `translate(${left}px, ${top}px)`;

  if (instant) {
    caret.getBoundingClientRect();
    caret.classList.remove("is-instant");
  }
}

function keepCurrentLineVisible() {
  const current = wordElements[state.index];
  const lineHeight = current.offsetHeight;

  if (current.offsetTop < lineHeight * 2) return;

  const firstLineTop = lines.firstElementChild.offsetTop;
  const firstLine = wordElements.filter(
    (element) => element.isConnected && element.offsetTop === firstLineTop,
  );

  for (const element of firstLine) {
    element.remove();
  }
}

function showActivity() {
  typing.classList.add("is-typing");

  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => typing.classList.remove("is-typing"), IDLE_DELAY);
}

function fadeIn(element, from, duration) {
  element.animate([{ opacity: from }, { opacity: 1 }], { duration, easing: "ease-out" });
}

// Scoring

function countCorrectChars() {
  let total = 0;

  for (let i = 0; i < state.index; i++) {
    if (state.typed[i] === state.words[i]) total += state.words[i].length + 1;
  }

  const current = state.typed[state.index] ?? "";
  if (state.words[state.index].startsWith(current)) total += current.length;

  return total;
}

function countTypedChars() {
  let total = 0;

  for (let i = 0; i < state.index; i++) {
    total += state.typed[i].length + 1;
  }

  return total + (state.typed[state.index] ?? "").length;
}

function countCharacters() {
  let correct = 0;
  let wrong = 0;

  for (let i = 0; i <= state.index; i++) {
    const word = state.words[i];
    const typed = state.typed[i] ?? "";
    const isCurrent = i === state.index;
    const total = Math.max(word.length, typed.length);

    for (let p = 0; p < total; p++) {
      if (p >= typed.length) {
        if (!isCurrent) wrong++;
      } else if (typed[p] === word[p]) {
        correct++;
      } else {
        wrong++;
      }
    }
  }

  return { correct, wrong };
}

function countKeys(previous, next, word) {
  let added = 0;

  for (let p = previous.length; p < next.length; p++) {
    if (next[p] === word[p]) {
      state.correctKeys++;
    } else {
      state.wrongKeys++;
      state.secondErrors++;
    }

    added++;
  }

  state.secondKeys += added;
  return added;
}

function measureConsistency(samples) {
  if (samples.length < 2) return 100;

  const mean = average(samples);
  if (mean === 0) return 0;

  const variance = average(samples.map((sample) => (sample - mean) ** 2));
  const variation = Math.sqrt(variance) / mean;

  return Math.max(0, Math.round(100 * (1 - variation)));
}

function elapsedSeconds() {
  return (performance.now() - state.startedAt) / 1000;
}

function speedAt(seconds) {
  if (seconds <= 0) return 0;
  return Math.round(countCorrectChars() / 5 / (seconds / 60));
}

// Timer

function updateLive() {
  const started = state.startedAt !== null;

  live.classList.toggle("is-idle", !started);

  if (!started) {
    live.textContent = "start typing to begin";
    return;
  }

  const progress =
    state.mode === "time"
      ? `${state.length - state.timeline.length} s`
      : `${state.index} / ${state.length}`;

  live.textContent = `${progress} · ${speedAt(elapsedSeconds())} wpm`;
}

function recordSecond(second, duration) {
  state.timeline.push({
    second,
    wpm: speedAt(second),
    raw: Math.round((state.secondKeys / duration) * 12),
    errors: state.secondErrors,
  });

  state.secondKeys = 0;
  state.secondErrors = 0;
}

function startTimer() {
  state.startedAt = performance.now();
  state.timer = setInterval(tick, 1000);

  updateLive();
  fadeIn(live, 0, 200);
}

function tick() {
  recordSecond(state.timeline.length + 1, 1);

  if (state.mode === "time" && state.timeline.length >= state.length) {
    finish();
    return;
  }

  updateLive();
  fadeIn(live, 0.5, 200);
}

function finish() {
  if (state.finished) return;

  state.finished = true;
  clearInterval(state.timer);
  input.blur();

  const seconds = state.mode === "time" ? state.length : elapsedSeconds();
  const partial = seconds - state.timeline.length;

  if (state.timeline.length === 0 || partial >= MIN_PARTIAL_SECOND) {
    recordSecond(Math.round(seconds * 10) / 10, partial);
  }

  const minutes = seconds / 60;
  const keys = state.correctKeys + state.wrongKeys;

  saveResult({
    date: Date.now(),
    mode: state.mode,
    length: state.length,
    seconds: Math.round(seconds * 10) / 10,
    wpm: Math.round(countCorrectChars() / 5 / minutes),
    raw: Math.round(countTypedChars() / 5 / minutes),
    accuracy: keys ? Math.round((state.correctKeys / keys) * 100) : 0,
    mistakes: state.wrongKeys,
    characters: countCharacters(),
    consistency: measureConsistency(state.timeline.map((sample) => sample.raw)),
    timeline: state.timeline,
  });

  writeStorage(STORAGE_KEYS.repeat, {
    mode: state.mode,
    length: state.length,
    words: state.words,
  });

  location.href = "results.html";
}

// Typing

function commitWord() {
  const word = state.words[state.index];
  const typed = state.typed[state.index];
  const isCorrect = typed === word;

  if (isCorrect) {
    state.correctKeys++;
  } else {
    state.wrongKeys++;
    state.secondErrors++;
  }
  state.secondKeys++;

  wordElements[state.index].classList.toggle("error", !isCorrect);

  if (state.mode === "words" && state.index === state.words.length - 1) {
    finish();
    return;
  }

  state.index++;
  input.value = "";

  addMoreWords();
  keepCurrentLineVisible();
  placeCaret();

  if (state.mode === "words") updateLive();
}

function pressedKey(typed, committing, deleted) {
  if (committing) return " ";
  if (deleted) return "Backspace";
  return typed.at(-1);
}

function handleInput() {
  if (state.finished) return;

  const value = input.value;
  const spaceAt = value.indexOf(" ");
  const word = state.words[state.index];
  const previous = state.typed[state.index] ?? "";
  const typed = (spaceAt === -1 ? value : value.slice(0, spaceAt)).slice(
    0,
    word.length + MAX_EXTRA_LETTERS,
  );

  if (typed.length > 0 && state.startedAt === null) {
    startTimer();
  }

  const added = countKeys(previous, typed, word);
  const committing = spaceAt !== -1 && typed.length > 0;
  const deleted = typed.length < previous.length;

  state.typed[state.index] = typed;

  if (added > 0) showActivity();

  if (settings.sound && (added > 0 || committing || deleted)) {
    playKeySound(pressedKey(typed, committing, deleted));
  }

  renderWord(state.index);

  if (committing) {
    commitWord();
    return;
  }

  if (input.value !== typed) input.value = typed;

  placeCaret();

  const isLastWord = state.index === state.words.length - 1;
  if (state.mode === "words" && isLastWord && typed === word) finish();
}

function handleKeydown(event) {
  if (BLOCKED_KEYS.includes(event.key)) {
    event.preventDefault();
    return;
  }

  if (event.key !== "Backspace" || input.value !== "" || state.index === 0) return;

  const previous = state.index - 1;
  const canGoBack =
    state.typed[previous] !== state.words[previous] && wordElements[previous].isConnected;

  if (!canGoBack) return;

  event.preventDefault();

  state.index = previous;

  if (settings.sound) playKeySound("Backspace");
  input.value = state.typed[previous];
  wordElements[previous].classList.remove("error");

  placeCaret();
  if (state.mode === "words" && state.startedAt !== null) updateLive();
}

// Summary

function setSummary(name, value) {
  document.querySelector(`[data-summary="${name}"]`).textContent = value;
}

function showSummary() {
  const results = getResults();
  if (results.length === 0) return;

  const last = results.at(-1);
  const best = bestOf(results);
  const recent = results.slice(-10);

  setSummary("last", last.wpm);
  setSummary("last-note", `wpm · ${formatMode(last)}`);

  setSummary("best", best.wpm);
  setSummary("best-note", `wpm · ${formatMode(best)}`);

  setSummary("average", Math.round(average(recent.map((result) => result.wpm))));
  setSummary("average-note", `wpm · last ${recent.length}`);

  setSummary("accuracy", `${Math.round(average(results.map((result) => result.accuracy)))}%`);
}

// Test setup

function renderModeBar() {
  for (const button of modeBar.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", button.dataset.mode === state.mode);
  }

  const buttons = LENGTHS[state.mode].map((length) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mode-option";
    button.dataset.length = length;
    button.textContent = length;
    button.setAttribute("aria-pressed", length === state.length);
    return button;
  });

  lengthGroup.replaceChildren(...buttons);
}

function startTest(words) {
  clearInterval(state.timer);

  Object.assign(state, {
    words: words ?? poolWords(),
    typed: [],
    index: 0,
    startedAt: null,
    timer: 0,
    finished: false,
    correctKeys: 0,
    wrongKeys: 0,
    secondKeys: 0,
    secondErrors: 0,
    timeline: [],
  });

  input.value = "";

  renderModeBar();
  renderWords();
  updateLive();

  input.focus();
}

function startOver() {
  startTest([...state.words]);
}

function newWords() {
  savePool(pickWords(POOL_SIZE));
  startTest();
  fadeIn(lines, 0, 180);
}

function changeTest(mode, length) {
  state.mode = mode;
  state.length = length;

  saveSettings({ mode, length });
  startTest();
}

function loadRepeat() {
  const params = new URLSearchParams(location.search);
  if (!params.has("repeat")) return null;

  history.replaceState(null, "", location.pathname);
  return readStorage(STORAGE_KEYS.repeat, null);
}

function loadNewWords() {
  const params = new URLSearchParams(location.search);
  if (!params.has("new")) return false;

  history.replaceState(null, "", location.pathname);
  return true;
}

function loadPractice() {
  const params = new URLSearchParams(location.search);
  if (params.get("practice") !== "home") return null;

  history.replaceState(null, "", location.pathname);
  return pickWords(PRACTICE_LENGTH, null, HOME_ROW_WORDS);
}

function handleModeBarClick(event) {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.mode && button.dataset.mode !== state.mode) {
    changeTest(button.dataset.mode, DEFAULT_LENGTHS[button.dataset.mode]);
  } else if (button.dataset.length && Number(button.dataset.length) !== state.length) {
    changeTest(state.mode, Number(button.dataset.length));
  }

  input.focus();
}

function handleDocumentKey(event) {
  if (event.key === "Escape") {
    startOver();
    return;
  }

  if (document.activeElement === input) return;
  if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === " " && event.target.closest(INTERACTIVE)) return;

  input.focus();
}

function focusOnClick(event) {
  if (event.target.closest(INTERACTIVE)) return;
  input.focus();
}

if (!LENGTHS[state.mode]?.includes(state.length)) {
  state.mode = DEFAULT_SETTINGS.mode;
  state.length = DEFAULT_SETTINGS.length;
}

input.addEventListener("input", handleInput);
input.addEventListener("keydown", handleKeydown);
input.addEventListener("paste", (event) => event.preventDefault());

modeBar.addEventListener("click", handleModeBarClick);
newWordsButton.addEventListener("click", newWords);
document.addEventListener("keydown", handleDocumentKey);
document.addEventListener("click", focusOnClick);
window.addEventListener("resize", () => placeCaret(true));
document.fonts?.ready.then(() => placeCaret(true));

if (settings.sound) preloadKeySounds();

loadPool(loadNewWords());
showSummary();

const repeat = loadRepeat();
const practice = loadPractice();

if (repeat) {
  state.mode = repeat.mode;
  state.length = repeat.length;
  startTest(repeat.words);
} else if (practice) {
  state.mode = "words";
  state.length = PRACTICE_LENGTH;
  startTest(practice);
} else {
  startTest();
}
