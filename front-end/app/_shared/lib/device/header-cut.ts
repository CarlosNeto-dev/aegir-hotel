/*
 * O corte do header de computador, para o JavaScript. Os números são os de
 * $header-desktop e $header-large-text-max (_styles/tools/_breakpoints.scss),
 * e header-cut.test.ts confere que os dois lados batem: o CSS do header e a
 * página da suíte trocam de versão no mesmo ponto.
 */
export const HEADER_DESKTOP_PX = 880;

/* Com texto Grande ou Maior, a pílula de computador só cabe depois disto. */
export const HEADER_LARGE_TEXT_MAX_PX = 1023;

/* A pílula de computador aparece (texto normal): o menu do celular fecha. */
export const DESKTOP_HEADER_QUERY = `(min-width: ${HEADER_DESKTOP_PX}px)`;

/* Abaixo do corte: o header do celular, com qualquer texto. */
export const PHONE_QUERY = `(max-width: ${HEADER_DESKTOP_PX - 1}px)`;

/* A faixa em que o texto Grande ou Maior ainda pede o header do celular. */
export const LARGE_TEXT_BAND_QUERY = `(min-width: ${HEADER_DESKTOP_PX}px) and (max-width: ${HEADER_LARGE_TEXT_MAX_PX}px)`;

/* Os tamanhos de texto que aumentam o rem a ponto de a pílula não caber. */
const LARGE_TEXT = new Set(["large", "larger"]);

/*
 * O header do celular está na tela? A mesma regra do mixin
 * below-header-desktop: abaixo do corte, ou na faixa com texto grande.
 */
export function isPhoneHeader(narrow: boolean, inLargeTextBand: boolean, textSize: string | undefined): boolean {
  return narrow || (inLargeTextBand && LARGE_TEXT.has(textSize ?? ""));
}
