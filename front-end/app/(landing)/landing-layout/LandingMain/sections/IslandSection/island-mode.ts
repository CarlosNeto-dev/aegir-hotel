/*
 * Os três jeitos de mostrar a ilha (data-mode na seção):
 * - pin: a cena presa, e a rolagem leva a câmera de lugar em lugar;
 * - static: menos movimento, o mapa inteiro parado e os cartões em lista;
 * - cards: o celular, sem o mapa. O índice troca o cartão do lugar, e o
 *   cartão "De volta ao hotel" fica embaixo. Num celular o mapa ficava
 *   espremido entre o header e o índice, e o índice cobria a parte de baixo.
 */
export type IslandMode = "pin" | "static" | "cards";

/* O celular do site: abaixo de $tablet (768px), o mesmo corte do below-tablet do SCSS. */
export const ISLAND_PHONE = "(max-width: 767px)";

/* O modo da ilha para esta tela e esta preferência de movimento. */
export function pickIslandMode({ phone, lessMotion }: { phone: boolean; lessMotion: boolean }): IslandMode {
  if (phone) return "cards";
  return lessMotion ? "static" : "pin";
}
