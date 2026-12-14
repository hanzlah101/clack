const STORAGE_KEYS = {
  results: "clack.results",
  settings: "clack.settings",
  repeat: "clack.repeat",
  words: "clack.words",
};

const DEFAULT_SETTINGS = {
  theme: "light",
  fontSize: "medium",
  sound: true,
  mode: "time",
  length: 30,
};

const KEY_VOLUME = 0.7;

const keySounds = {};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function getSettings() {
  return { ...DEFAULT_SETTINGS, ...readStorage(STORAGE_KEYS.settings, {}) };
}

function saveSettings(changes) {
  const settings = { ...getSettings(), ...changes };

  writeStorage(STORAGE_KEYS.settings, settings);
  applySettings(settings);

  return settings;
}

function applySettings(settings) {
  const root = document.documentElement;

  root.dataset.theme = settings.theme;
  root.dataset.fontSize = settings.fontSize;
}

function getResults() {
  return readStorage(STORAGE_KEYS.results, []);
}

function saveResult(result) {
  const results = getResults();

  results.push(result);
  writeStorage(STORAGE_KEYS.results, results);
}

function clearResults() {
  try {
    for (const key of [STORAGE_KEYS.results, STORAGE_KEYS.repeat, STORAGE_KEYS.words]) {
      localStorage.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

function formatMode(result) {
  return result.mode === "time" ? `${result.length} s` : `${result.length} words`;
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatShortDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function bestOf(list) {
  return list.reduce((top, result) => (result.wpm > top.wpm ? result : top));
}

function average(values) {
  if (values.length === 0) return 0;

  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
}

function keySoundName(key) {
  if (key === " ") return "space";
  if (key === "Backspace") return "backspace";
  if (/^[a-z]$/.test(key)) return `key-${key}`;
  return "key-j";
}

function loadKeySound(name) {
  keySounds[name] ??= new Audio(`sounds/${name}.wav`);
  return keySounds[name];
}

function preloadKeySounds() {
  for (const key of "abcdefghijklmnopqrstuvwxyz ") {
    loadKeySound(keySoundName(key));
  }

  loadKeySound("backspace");
}

function playKeySound(key) {
  const sound = loadKeySound(keySoundName(key)).cloneNode();

  sound.volume = KEY_VOLUME;
  sound.play().catch(() => {});
}

applySettings(getSettings());
