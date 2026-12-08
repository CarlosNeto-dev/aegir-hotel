// Relativo de propósito: o next.config.ts importa este arquivo, e o Next carrega
// a config com um require simples, que não entende o atalho @/.
import { photoSrc } from "./data/photo-paths";

/*
 * O peso das fotos, escolhido pelo "Gráficos" dos Ajustes (Leve, Médio,
 * Pesado). Só muda os arquivos: o tamanho na tela, o desenho e as animações
 * ficam iguais em todos os níveis.
 */
export type PhotoQualityId = "light" | "medium" | "heavy";

/*
 * A qualidade de compressão do otimizador do Next em cada nível. O Médio é o
 * padrão do Next (75); acima de 80 o arquivo cresce sem diferença que se veja
 * no tamanho em que as fotos aparecem. Os três valores precisam estar em
 * images.qualities do next.config.ts.
 */
export const PHOTO_QUALITY: Readonly<Record<PhotoQualityId, number>> = {
  light: 50,
  medium: 75,
  heavy: 80,
};

/*
 * Até que densidade de tela cada nível busca pixels: Leve 1,5x, Médio 2x,
 * Pesado a da tela. O Leve parava em 1x, e no celular (2x a 3x) as fotos
 * ficavam visivelmente macias; 1,5x ainda pede só um quarto dos pixels de 3x.
 */
export const MAX_DENSITY: Readonly<Record<PhotoQualityId, number>> = {
  light: 1.5,
  medium: 2,
  heavy: Number.POSITIVE_INFINITY,
};

/* A largura do mapa menor da Ilha (o arquivo inteiro tem 3600 px). */
const SMALL_MAP_WIDTH = 2048;

/*
 * Quanto encolher o `sizes` para o navegador buscar a foto na densidade do
 * nível e não na da tela. Ele multiplica o sizes pela densidade: numa tela de
 * 3x, o fator 1/3 faz ele pedir a foto de 1x.
 */
export function densityFactor(level: PhotoQualityId, dpr: number): number {
  if (!Number.isFinite(dpr) || dpr <= 0) return 1;
  return Math.min(1, MAX_DENSITY[level] / dpr);
}

/*
 * O mesmo sizes com cada largura multiplicada por `factor` (as condições
 * ficam). Cada entrada é [condição] largura; a largura é o fim da entrada:
 * uma palavra só (48vw, 7rem) ou uma função inteira, como calc(100vw - 4rem).
 *
 * Escrita em JavaScript antigo e sem nada de fora: o script do <head>
 * (photo-level-script.ts) roda este mesmo texto antes do React, e os dois
 * precisam dar o mesmo sizes, letra por letra, para a foto não baixar de novo.
 */
export function scaleSizes(sizes: string, factor: number): string {
  // Arredondado antes de comparar: uma tela de 1.0000000149 dá 0.99999998, que é 1.
  var scale = Number(factor.toFixed(4));
  if (!(scale < 1)) return sizes;
  var entries: string[] = [];
  var depth = 0;
  var start = 0;
  var i;

  // As vírgulas de fora dos parênteses separam as entradas.
  for (i = 0; i < sizes.length; i += 1) {
    var char = sizes.charAt(i);
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    else if (char === "," && depth === 0) {
      entries.push(sizes.slice(start, i).replace(/^\s+|\s+$/g, ""));
      start = i + 1;
    }
  }
  entries.push(sizes.slice(start).replace(/^\s+|\s+$/g, ""));

  for (var e = 0; e < entries.length; e += 1) {
    var entry = entries[e];
    var cut = -1;
    if (entry.charAt(entry.length - 1) === ")") {
      depth = 0;
      for (i = entry.length - 1; i >= 0; i -= 1) {
        if (entry.charAt(i) === ")") depth += 1;
        else if (entry.charAt(i) === "(") depth -= 1;
        if (depth === 0) break;
      }
      cut = i;
      while (cut > 0 && /[a-z-]/i.test(entry.charAt(cut - 1))) cut -= 1;
      // Sem nome antes do parêntese, a entrada é só uma condição: não há largura para encolher.
      if (cut === i) continue;
    } else {
      cut = entry.lastIndexOf(" ") + 1;
    }
    var condition = entry.slice(0, cut).replace(/\s+$/, "");
    var scaled = "calc(" + entry.slice(cut) + " * " + scale + ")";
    entries[e] = condition ? condition + " " + scaled : scaled;
  }
  return entries.join(", ");
}

/* O sizes de uma foto no nível escolhido, para uma tela com esta densidade. */
export function photoSizes(sizes: string, level: PhotoQualityId, dpr: number): string {
  return scaleSizes(sizes, densityFactor(level, dpr));
}

/* O endereço que o otimizador do Next serve para uma foto nesta largura e qualidade. */
export function optimizedUrl(src: string, width: number, quality: number): string {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

/*
 * O mapa da Ilha. Na tela grande, a câmera aproxima até 1 px de tela por px
 * do arquivo, então Médio e Pesado usam o arquivo inteiro (3600 px); o Leve
 * aceita um mapa um pouco mais macio no zoom máximo em troca de um arquivo bem
 * menor. No celular (`phone`), a tela mostra só um pedaço da ilha de cada vez
 * e o arquivo inteiro custava uns 600 KB: os três níveis usam o de 2048 px,
 * cada um na sua qualidade.
 */
export function islandMapSrc(file: string, level: PhotoQualityId, phone: boolean): string {
  const src = photoSrc(file);
  return phone || level === "light" ? optimizedUrl(src, SMALL_MAP_WIDTH, PHOTO_QUALITY[level]) : src;
}
