/* A altura usada quando não há <header> na página, e o mínimo da medida. */
const FALLBACK = 64;

/*
 * Onde termina o header, em px a partir do topo da janela: as cenas presas da
 * landing começam abaixo dele para nada ficar escondido. Soma o topo do
 * elemento que segura o header (o offsetParent), porque o offsetTop do header
 * conta só a partir dele.
 */
export function headerBottom(): number {
  const header = document.querySelector("header");
  if (!header) return FALLBACK;

  const holder = header.offsetParent instanceof HTMLElement ? header.offsetParent.offsetTop : 0;
  return Math.max(FALLBACK, holder + header.offsetTop + header.offsetHeight);
}
