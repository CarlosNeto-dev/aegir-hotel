import { MAX_DENSITY, PHOTO_QUALITY, scaleSizes } from "./photo-quality";

/*
 * As fotos do primeiro HTML já pedem o arquivo do nível de "Gráficos".
 *
 * O servidor não sabe o nível (ele mora no localStorage) e manda cada foto
 * no Médio. O React só aplica o nível depois de hidratar, e até lá as fotos
 * lazy perto da tela já começaram a baixar no peso errado: no Leve, a
 * página mais curta deixava a primeira tela inteira no arquivo de 3x.
 *
 * Este script vai no <head>, logo depois do dos Ajustes (que pôs o nível no
 * <html>). Enquanto o HTML chega, ele acerta o sizes e a qualidade de cada
 * <img> marcada com PHOTO_LEVEL_ATTR. Uma foto lazy só é pedida depois do
 * layout, então chega a tempo. Quando o React aplica o nível, o texto é o
 * mesmo (scaleSizes é a mesma função) e a foto não baixa de novo.
 */
export const PHOTO_LEVEL_ATTR = "data-photo-level";

/* O teto de densidade de cada nível, com 0 no lugar de "sem teto" (o JSON não tem Infinity). */
const DENSITIES = Object.fromEntries(
  Object.entries(MAX_DENSITY).map(([level, max]) => [level, Number.isFinite(max) ? max : 0]),
);

/*
 * Roda como texto, por isso tudo chega pelos argumentos e é JavaScript
 * antigo (o teste em app/head-scripts.test.ts confere).
 */
function levelPhotos(
  attr: string,
  qualities: Record<string, number>,
  densities: Record<string, number>,
  base: number,
  scale: (sizes: string, factor: number) => string,
): void {
  var root = document.documentElement;
  var level = root.getAttribute("data-photo-quality") || "";
  var quality = qualities[level];
  if (!quality || typeof MutationObserver === "undefined") return;

  var max = densities[level];
  var dpr = window.devicePixelRatio || 1;
  var factor = max && dpr > max ? max / dpr : 1;
  // O mesmo arredondamento do scaleSizes: 0.99999998 (uma tela de 1.0000000149) é 1.
  if (Number(factor.toFixed(4)) >= 1 && quality === base) return;

  var withQuality = function (url: string | null) {
    return url ? url.replace(/([?&]q=)\d+/g, "$1" + quality) : url;
  };

  // As fotos já acertadas. Um lote do observador pode trazer a foto e os
  // blocos em volta dela (cada um é um registro), e o sizes encolhia de novo
  // a cada um: calc(calc(calc(92vw * 0.5) * 0.5) * 0.5).
  var done: Element[] = [];

  var fix = function (image: Element) {
    // Uma foto que não é lazy o navegador já pediu: trocar agora baixaria duas vezes.
    if (image.getAttribute("loading") !== "lazy" || done.indexOf(image) !== -1) return;
    done.push(image);
    var sizes = image.getAttribute("sizes");
    if (sizes) image.setAttribute("sizes", scale(sizes, factor));
    var set = withQuality(image.getAttribute("srcset"));
    if (set) image.setAttribute("srcset", set);
    var src = withQuality(image.getAttribute("src"));
    if (src) image.setAttribute("src", src);
  };

  // As fotos marcadas entre os elementos que o HTML acabou de trazer.
  var take = function (records: MutationRecord[]) {
    for (var r = 0; r < records.length; r++) {
      var nodes = records[r].addedNodes;
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n] as Element;
        if (node.nodeType !== 1) continue;
        if (node.tagName === "IMG" && node.hasAttribute(attr)) fix(node);
        var inside = node.querySelectorAll("img[" + attr + "]");
        for (var i = 0; i < inside.length; i++) fix(inside[i]);
      }
    }
  };

  var observer = new MutationObserver(take);
  observer.observe(root, { childList: true, subtree: true });

  // Com o HTML inteiro lido, o React assume (ele já sabe o nível). O que o
  // observador ainda não tinha entregue entra antes de ele parar.
  document.addEventListener("DOMContentLoaded", function stop() {
    document.removeEventListener("DOMContentLoaded", stop);
    take(observer.takeRecords());
    observer.disconnect();
  });
}

/*
 * O <script> que vai no <head> junto do dos Ajustes (settings-script.ts).
 * A qualidade de base é a do Médio, o nível que o servidor manda.
 */
export const photoLevelScript = `(${levelPhotos.toString()})(${JSON.stringify(PHOTO_LEVEL_ATTR)},${JSON.stringify(PHOTO_QUALITY)},${JSON.stringify(DENSITIES)},${PHOTO_QUALITY.medium},${scaleSizes.toString()})`;
