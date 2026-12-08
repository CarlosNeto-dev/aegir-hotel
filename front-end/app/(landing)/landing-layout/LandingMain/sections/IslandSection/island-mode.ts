/*
 * Os dois jeitos de mostrar a ilha (data-mode na seção):
 * - pin: a cena presa, e a rolagem leva a câmera de lugar em lugar (também
 *   no celular: o mapa com os números é o que a seção tem de próprio);
 * - static: menos movimento, o mapa inteiro parado e os cartões em lista.
 */
export type IslandMode = "pin" | "static";

/* O celular do site: abaixo de $tablet (768px), o mesmo corte do below-tablet do SCSS. */
export const ISLAND_PHONE = "(max-width: 767px)";

/* O modo da ilha para esta preferência de movimento. */
export function pickIslandMode({ lessMotion }: { lessMotion: boolean }): IslandMode {
  return lessMotion ? "static" : "pin";
}

/*
 * No celular, na cena presa, o cartão fica recolhido no número, no tempo e
 * no nome, e "Detalhes" o abre: o cartão inteiro tomava metade da tela, e o
 * mapa ficava espremido entre o header e o índice.
 */
export function foldsCards({ mode, phone }: { mode: IslandMode; phone: boolean }): boolean {
  return mode === "pin" && phone;
}
