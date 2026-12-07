import {
  COLOR_OPTIONS,
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  type PresetValues,
  type Settings,
} from "./settings-options";

/* A predefinição de cada tipo de aparelho, para a primeira visita. */
type DevicePresets = { weak: PresetValues; strong: PresetValues };

/* Sem nada salvo, um aparelho fraco começa no Médio e um forte no Pesado. */
const DEVICE_PRESETS: DevicePresets = {
  weak: PRESETS.medium,
  strong: PRESETS.heavy,
};

/*
 * As cores que existem hoje. Vão para o readSettings como argumento, porque
 * ele roda como texto no <head> e não enxerga os imports deste arquivo.
 */
const COLOR_IDS: readonly string[] = COLOR_OPTIONS.map((color) => color.id);

/*
 * Os Ajustes salvos, já sem as escolhas que saíram do site. Sem nada salvo,
 * os padrões com a predefinição que o aparelho aguenta: fraco é ter até 4
 * núcleos ou até 4 GB de memória.
 *
 * Esta função e a applySettings chegam ao <head> por .toString(), dentro do
 * settingsScript. Por isso não usam nada importado: tudo chega pelos
 * argumentos.
 */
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

/*
 * Leva os Ajustes para o <html>, em data-attributes e variáveis de cor que
 * o CSS lê. A cor de foco "Tinta" tira a variável, e vale a do CSS.
 */
export function applySettings(settings: Settings): void {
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

/* Os Ajustes salvos, lidos no React pelo mesmo código do <head>. */
export function loadSettings(): Settings {
  return readSettings(SETTINGS_KEY, DEFAULT_SETTINGS, DEVICE_PRESETS, COLOR_IDS);
}

/*
 * O script do <head> (layout.tsx): aplica os Ajustes salvos antes de o React
 * carregar. Os valores entram como JSON; as duas funções, como texto. Um erro
 * ali não quebra a página: o SettingsProvider aplica os Ajustes depois.
 */
export const settingsScript = `(function(read,apply){try{apply(read(${JSON.stringify(SETTINGS_KEY)},${JSON.stringify(DEFAULT_SETTINGS)},${JSON.stringify(DEVICE_PRESETS)},${JSON.stringify(COLOR_IDS)}))}catch(e){}})(${readSettings.toString()},${applySettings.toString()})`;
