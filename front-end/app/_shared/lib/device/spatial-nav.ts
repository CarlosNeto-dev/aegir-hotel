/*
 * Navegação espacial para o controle remoto: cada seta leva ao controle mais
 * perto naquela direção, pela posição na tela. É o que as TVs fazem, e serve
 * para qualquer desenho (o painel à esquerda, as gavetas e as setas da foto à
 * direita) sem uma lista de vizinhos escrita à mão.
 */

/* Uma caixa na tela, nas medidas do getBoundingClientRect, sem depender do DOM. */
export type Box = { left: number; top: number; right: number; bottom: number };

/* A seta apertada no controle. */
export type Direction = "up" | "down" | "left" | "right";

/* Um desalinho de 1px não conta como "ao lado". */
const SLACK = 1;

/* O desvio para o lado pesa mais que a distância: ▼ prefere o que está bem embaixo. */
const SIDE_WEIGHT = 2;

/* O vão entre dois trechos de uma mesma linha: 0 quando eles se sobrepõem. */
function gap(startA: number, endA: number, startB: number, endB: number): number {
  return Math.max(0, startB - endA, startA - endB);
}

/* O candidato está inteiro do lado pedido do ponto de partida? */
function isAhead(from: Box, to: Box, direction: Direction): boolean {
  if (direction === "down") return to.top >= from.bottom - SLACK;
  if (direction === "up") return to.bottom <= from.top + SLACK;
  if (direction === "right") return to.left >= from.right - SLACK;
  return to.right <= from.left + SLACK;
}

/*
 * A distância de borda a borda na direção da seta, mais o vão para o lado
 * (com peso). Medir entre centros punha o − dos hóspedes, pequeno e no canto
 * da linha, "mais longe" que a pílula de reservar, e ▼ pulava os hóspedes.
 */
function cost(from: Box, to: Box, direction: Direction): number {
  const vertical = direction === "up" || direction === "down";
  const ahead = vertical ? gap(from.top, from.bottom, to.top, to.bottom) : gap(from.left, from.right, to.left, to.right);
  const side = vertical ? gap(from.left, from.right, to.left, to.right) : gap(from.top, from.bottom, to.top, to.bottom);
  return ahead + SIDE_WEIGHT * side;
}

/* O índice do candidato mais perto na direção da seta, ou -1 quando não há nenhum. */
export function nextInDirection(from: Box, candidates: readonly Box[], direction: Direction): number {
  let best = -1;
  let bestCost = Infinity;

  candidates.forEach((to, index) => {
    if (to === from || !isAhead(from, to, direction)) return;
    const value = cost(from, to, direction);
    if (value < bestCost) {
      best = index;
      bestCost = value;
    }
  });

  return best;
}
