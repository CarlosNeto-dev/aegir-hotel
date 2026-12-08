import { MAX_DENSITY, PHOTO_QUALITY, type PhotoQualityId } from "@/app/_shared/lib/photo-quality";

/*
 * As fotos da tela de carregamento seguem o peso escolhido em "Gráficos"
 * desde o primeiro byte. O servidor não sabe o nível (ele mora no
 * localStorage), então manda cada <img> só com o endereço do arquivo neste
 * atributo, sem src. Logo depois das fotos, um <script> lê o nível que o
 * script dos Ajustes já pôs no <html> (data-photo-quality) e dá a cada uma o
 * srcset, o sizes e o src. Sem JavaScript as fatias nem entram na tela, então
 * nada se perde.
 *
 * Isso também tira as 9 fotos do <head>: o React punha um preload para cada
 * <img> não lazy, e o celular baixava a de 3840 px antes da de 1080 px.
 */
export const LOADER_PHOTO_ATTR = "data-loader-src";

/* As larguras que o otimizador do Next serve (imageSizes a partir de 256 e deviceSizes, os padrões). */
const WIDTHS = [256, 384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840];

/* A largura do src de reserva, para o navegador que não lê srcset. */
const FALLBACK_WIDTH = 1080;

/* O teto de densidade de cada nível, com 0 no lugar de "sem teto" (o JSON não tem Infinity). */
const DENSITIES = Object.fromEntries(
  Object.entries(MAX_DENSITY).map(([level, max]) => [level, Number.isFinite(max) ? max : 0]),
) as Record<PhotoQualityId, number>;

/*
 * Roda como texto, no meio do <body>, por isso não usa nada importado (tudo
 * chega pelos argumentos) e é escrita em JavaScript antigo, como os scripts
 * do <head> (o teste em app/head-scripts.test.ts confere). As fatias têm a
 * largura da tela: o sizes é 100vw, encolhido até o teto do nível.
 */
function fillLoaderPhotos(
  attr: string,
  widths: number[],
  fallback: number,
  qualities: Record<string, number>,
  densities: Record<string, number>,
): void {
  var level = document.documentElement.getAttribute("data-photo-quality") || "medium";
  if (!qualities[level]) level = "medium";
  var quality = qualities[level];
  var max = densities[level];
  var dpr = window.devicePixelRatio || 1;
  var sizes = max && dpr > max ? "calc(100vw * " + Number((max / dpr).toFixed(4)) + ")" : "100vw";
  var images = document.querySelectorAll("img[" + attr + "]");

  for (var i = 0; i < images.length; i++) {
    var image = images[i] as HTMLImageElement;
    var url = "/_next/image?url=" + encodeURIComponent(image.getAttribute(attr) || "") + "&q=" + quality;
    var set = [];
    for (var j = 0; j < widths.length; j++) {
      set.push(url.replace("&q=", "&w=" + widths[j] + "&q=") + " " + widths[j] + "w");
    }
    // O sizes e o srcset antes do src: com o src primeiro, o navegador já pediria o arquivo de reserva.
    image.setAttribute("sizes", sizes);
    image.setAttribute("srcset", set.join(", "));
    image.setAttribute("src", url.replace("&q=", "&w=" + fallback + "&q="));
  }
}

/* O <script> que vai logo depois das fotos da tela de carregamento (SiteLoader.tsx). */
export const loaderPhotosScript = `(${fillLoaderPhotos.toString()})(${JSON.stringify(LOADER_PHOTO_ATTR)},${JSON.stringify(WIDTHS)},${FALLBACK_WIDTH},${JSON.stringify(PHOTO_QUALITY)},${JSON.stringify(DENSITIES)})`;
