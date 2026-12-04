import {
  COLOR_OPTIONS,
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  type PresetValues,
  type Settings,
} from "./settings-options";

type DevicePresets = { weak: PresetValues; strong: PresetValues };

const DEVICE_PRESETS: DevicePresets = {
  weak: PRESETS.medium,
  strong: PRESETS.heavy,
};

/*
 * As cores que existem hoje. Vão para o readSettings como argumento, porque
 * ele roda como texto no <head> e não enxerga os imports deste arquivo.
 */
const COLOR_IDS: readonly string[] = COLOR_OPTIONS.map((color) => color.id);

function readSettings(
  key: string,
  defaults: Settings,
  presets: DevicePresets,
  colors: readonly string[],
): Settings {
  let saved = null;

  try {
    saved = JSON.parse(localStorage.getItem(key) || "null");
  } catch (error) {}

  if (saved) {
    // Quem salvou antes, quando o recorte era só liga/desliga, continua igual.
    if (!saved.photoShape && saved.photoCut) saved.photoShape = "fragment";
    delete saved.photoCut;
    // "Reduzir movimento" saiu dos Ajustes: o pedido vem só do sistema.
    delete saved.reduceMotion;
    // A barra de progresso saiu dos Ajustes: no computador o aside faz o papel dela.
    delete saved.progressBar;
    // Madeira, Areia e Terracota saíram: a cor salva volta para o padrão.
    const colorKeys = ["cursorColor", "touchColor", "focusColor"];
    for (let i = 0; i < colorKeys.length; i++) {
      const name = colorKeys[i];
      if (saved[name] && colors.indexOf(saved[name]) === -1) delete saved[name];
    }
    return Object.assign({}, defaults, saved);
  }

  const device = navigator as Navigator & { deviceMemory?: number };
  const cores = device.hardwareConcurrency || 8;
  const memory = device.deviceMemory || 8;
  const weak = cores <= 4 || memory <= 4;

  return Object.assign({}, defaults, weak ? presets.weak : presets.strong);
}

export function applySettings(settings: Settings) {
  const root = document.documentElement;
  const flags = [
    ["letters", settings.letters],
    ["high-contrast", settings.highContrast],
    ["strong-focus", settings.strongFocus],
  ] as const;

  root.dataset.cursor = settings.cursor;
  root.dataset.touch = settings.touch;
  root.dataset.focus = settings.focus;
  root.dataset.textSize = settings.textSize;
  root.dataset.speed = settings.speed;
  root.dataset.photoShape = settings.photoShape;
  root.dataset.footer = settings.footer;
  root.dataset.font = settings.font;

  flags.forEach(([name, on]) => root.toggleAttribute(`data-${name}`, on));

  root.style.setProperty("--cursor-color", `var(--color-${settings.cursorColor})`);
  root.style.setProperty("--touch-color", `var(--color-${settings.touchColor})`);

  if (settings.focusColor === "ink") {
    root.style.removeProperty("--color-focus");
  } else {
    root.style.setProperty("--color-focus", `var(--color-${settings.focusColor})`);
  }
}

export function loadSettings() {
  return readSettings(SETTINGS_KEY, DEFAULT_SETTINGS, DEVICE_PRESETS, COLOR_IDS);
}

export const settingsScript = `(function(read,apply){try{apply(read(${JSON.stringify(SETTINGS_KEY)},${JSON.stringify(DEFAULT_SETTINGS)},${JSON.stringify(DEVICE_PRESETS)},${JSON.stringify(COLOR_IDS)}))}catch(e){}})(${readSettings.toString()},${applySettings.toString()})`;
