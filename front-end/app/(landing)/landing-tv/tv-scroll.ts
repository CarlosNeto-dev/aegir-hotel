/*
 * O texto de uma página da TV que não cabe (texto Grande ou Maior, uma nota
 * longa) rola com o controle remoto: ▼ desce, ▲ sobe. Nada fica cortado e
 * nada encolhe. A caixa que rola é marcada com data-tv-scroll; a rolagem
 * suave vem do CSS (scroll-behavior), que a tira com menos movimento.
 */

/* Quanto cada ▼ / ▲ anda: 70% da altura visível, e a última linha lida continua na tela. */
const STEP = 0.7;

/* Menos que 1px de sobra é arredondamento, não texto escondido. */
const SLACK = 1;

/* Se sobra texto escondido acima (above) e abaixo (below) da parte visível. */
export type ScrollEdges = { above: boolean; below: boolean };

/* Há texto escondido acima ou abaixo? Liga o degradê e a seta "continua". */
export function scrollEdges(box: HTMLElement): ScrollEdges {
  const max = box.scrollHeight - box.clientHeight;
  return { above: box.scrollTop > SLACK, below: max - box.scrollTop > SLACK };
}

/*
 * Marca a caixa com data-more-above / data-more-below enquanto houver texto
 * escondido, para o CSS mostrar o degradê e a seta. Remarca a cada rolagem e
 * quando o conteúdo muda de tamanho (a fonte chegando, o texto Grande). É um
 * ref de React 19: devolve a limpeza.
 */
export function watchScrollEdges(box: HTMLElement | null): (() => void) | undefined {
  if (!box) return undefined;

  const mark = () => {
    const { above, below } = scrollEdges(box);
    box.toggleAttribute("data-more-above", above);
    box.toggleAttribute("data-more-below", below);
  };
  mark();

  const observer = new ResizeObserver(mark);
  observer.observe(box);
  Array.from(box.children).forEach((child) => observer.observe(child));
  box.addEventListener("scroll", mark, { passive: true });

  return () => {
    observer.disconnect();
    box.removeEventListener("scroll", mark);
  };
}

/*
 * Rola a caixa um passo para baixo (1) ou para cima (-1). Devolve false
 * quando não há para onde ir: aí a tecla segue o caminho normal (o ▲ volta
 * para o arco, por exemplo).
 */
export function scrollBox(box: HTMLElement | null, direction: 1 | -1): boolean {
  if (!box) return false;

  const edges = scrollEdges(box);
  if (direction > 0 ? !edges.below : !edges.above) return false;

  const max = box.scrollHeight - box.clientHeight;
  const target = box.scrollTop + direction * box.clientHeight * STEP;
  box.scrollTop = Math.min(max, Math.max(0, target));
  return true;
}

/*
 * Uma página pode ter mais de uma caixa (o texto e os números debaixo da
 * foto). O ▼ desce a primeira até o fim e só então a seguinte; o ▲ desfaz na
 * ordem contrária, então a pessoa volta pelo mesmo caminho.
 */
export function scrollPage(boxes: readonly HTMLElement[], direction: 1 | -1): boolean {
  const ordered = direction > 0 ? boxes : [...boxes].reverse();
  return ordered.some((box) => scrollBox(box, direction));
}
