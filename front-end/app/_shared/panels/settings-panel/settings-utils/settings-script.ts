import {
  COLOR_OPTIONS,
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  type PresetValues,
  type Settings,
} from "./settings-options";
import { photoLevelScript } from "@/app/_shared/lib/photo-level-script";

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
 * argumentos. E são escritas em JavaScript antigo (var, function, for,
 * setAttribute, texto somado com +), como as do tvScript: uma TV velha que
 * não entende uma sintaxe nova descarta o <script> inteiro, e nenhum Ajuste
 * chega ao <html>. O teste em app/head-scripts.test.ts confere isso.
 */
function readSettings(
  key: string,
  defaults: Settings,
  presets: DevicePresets,
  colors: readonly string[],
): Settings {
  var saved = null;
  var extra;
  var result: Record<string, unknown> = {};
  var name;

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
    var colorKeys = ["cursorColor", "touchColor", "focusColor"];
    for (var i = 0; i < colorKeys.length; i++) {
      if (saved[colorKeys[i]] && colors.indexOf(saved[colorKeys[i]]) === -1) {
        delete saved[colorKeys[i]];
      }
    }
    // O peso das fotos chegou depois dos presets: quem salvou antes fica no nível do preset que tinha.
    if (!saved.photoQuality) {
      if (saved.letters) saved.photoQuality = "heavy";
      else if (saved.smoothScroll === false && saved.speed === "fast") saved.photoQuality = "light";
      else saved.photoQuality = "medium";
    }
    extra = saved;
  } else {
    var device = navigator as Navigator & { deviceMemory?: number };
    var cores = device.hardwareConcurrency || 8;
    var memory = device.deviceMemory || 8;
    extra = cores <= 4 || memory <= 4 ? presets.weak : presets.strong;
  }

  for (name in defaults) result[name] = defaults[name as keyof Settings];
  for (name in extra) result[name] = extra[name];

  return result as Settings;
}

/*
 * Leva os Ajustes para o <html>, em data-attributes e variáveis de cor que
 * o CSS lê. A cor de foco "Tinta" tira a variável, e vale a do CSS.
 */
export function applySettings(settings: Settings): void {
  var root = document.documentElement;
  var values: [string, string][] = [
    ["cursor", settings.cursor],
    ["touch", settings.touch],
    ["focus", settings.focus],
    ["text-size", settings.textSize],
    ["speed", settings.speed],
    ["photo-shape", settings.photoShape],
    ["footer", settings.footer],
    ["font", settings.font],
    ["photo-quality", settings.photoQuality],
  ];
  var flags: [string, boolean][] = [
    ["letters", settings.letters],
    ["high-contrast", settings.highContrast],
    ["strong-focus", settings.strongFocus],
  ];

  for (var i = 0; i < values.length; i++) {
    root.setAttribute("data-" + values[i][0], values[i][1]);
  }

  for (var j = 0; j < flags.length; j++) {
    if (flags[j][1]) {
      root.setAttribute("data-" + flags[j][0], "");
    } else {
      root.removeAttribute("data-" + flags[j][0]);
    }
  }

  root.style.setProperty("--cursor-color", "var(--color-" + settings.cursorColor + ")");
  root.style.setProperty("--touch-color", "var(--color-" + settings.touchColor + ")");

  if (settings.focusColor === "ink") {
    root.style.removeProperty("--color-focus");
  } else {
    root.style.setProperty("--color-focus", "var(--color-" + settings.focusColor + ")");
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
 * Logo atrás vem o das fotos (photo-level-script.ts), que precisa do nível
 * de "Gráficos" que este acabou de pôr no <html>.
 */
export const settingsScript = `(function(read,apply){try{apply(read(${JSON.stringify(SETTINGS_KEY)},${JSON.stringify(DEFAULT_SETTINGS)},${JSON.stringify(DEVICE_PRESETS)},${JSON.stringify(COLOR_IDS)}))}catch(e){}})(${readSettings.toString()},${applySettings.toString()});try{${photoLevelScript}}catch(e){}`;
