/*
 * Onde o "Role para baixo" não pode aparecer. O botão nunca fica por cima de
 * texto, controle ou de uma cena que pede silêncio (data-cue-off). Foto não
 * bloqueia: o corpo do mouse é preenchido com a cor do papel e se lê sobre ela.
 * Funções puras sobre o DOM: o componente só pergunta "pode?".
 */

/* Só as bordas de uma caixa: a zona do botão é montada à mão, sem DOMRect. */
type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

/* Folga em volta do botão: encostar também conta como cobrir. */
const PAD = 12;

/* Cenas com controles próprios (o palco da Suítes, a Galeria, a Comparação). */
const QUIET = "[data-cue-off]";

/* Um controle debaixo do botão roubaria o clique. */
const CONTROL =
  'a[href], button, input, select, textarea, summary, [role="tab"], [role="button"], [role="link"], [role="slider"], [tabindex]:not([tabindex="-1"])';

/* Texto que o botão esconderia se ficasse por cima. */
const TEXT = "h1, h2, h3, h4, h5, h6, p, li, dt, dd, figcaption, blockquote, label";

/* A grade de pontos sobre a área do botão (colunas × linhas). */
const GRID_COLUMNS = 5;
const GRID_ROWS = 3;

/* Duas caixas se cruzam (encostar a borda não conta). */
function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/* Algum elemento do seletor cruza a zona do botão? Pela caixa, então vale até para o que não recebe clique. */
function touchesAny(selector: string, zone: Box, button: Element): boolean {
  return Array.from(document.querySelectorAll(selector)).some((element) => {
    if (button.contains(element)) return false;
    const rect = element.getBoundingClientRect();
    return Boolean(rect.width && rect.height && overlaps(rect, zone));
  });
}

/* O elemento mais de cima naquele ponto, fora o próprio botão, é texto ou controle? */
function pointCovered(x: number, y: number, button: Element): boolean {
  const top = document.elementsFromPoint(x, y).find((element) => !button.contains(element));
  if (!top) return false;
  return Boolean(top.closest(CONTROL) || top.closest(TEXT));
}

/* Texto e controles são achados por pontos: um texto pode ter a caixa larga e estar vazio onde o botão fica. */
function gridCovered(zone: Box, button: Element): boolean {
  const width = zone.right - zone.left;
  const height = zone.bottom - zone.top;

  for (let column = 0; column < GRID_COLUMNS; column += 1) {
    for (let row = 0; row < GRID_ROWS; row += 1) {
      const x = zone.left + (width * (column + 0.5)) / GRID_COLUMNS;
      const y = zone.top + (height * (row + 0.5)) / GRID_ROWS;
      const inside = x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight;
      if (inside && pointCovered(x, y, button)) return true;
    }
  }

  return false;
}

/*
 * true quando o botão cobriria alguma coisa. No coverflow da TV ele nunca
 * aparece. Um botão ainda sem caixa (display: none) não cobre nada.
 */
export function cueBlocked(button: HTMLElement): boolean {
  if (document.documentElement.hasAttribute("data-tv-landing")) return true;

  const box = button.getBoundingClientRect();
  if (!box.width || !box.height) return false;

  const zone = {
    left: box.left - PAD,
    right: box.right + PAD,
    top: box.top - PAD,
    bottom: box.bottom + PAD,
  };

  return touchesAny(QUIET, zone, button) || gridCovered(zone, button);
}
