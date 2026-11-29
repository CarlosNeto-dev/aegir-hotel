/*
 * Regras do teclado que mais de um lugar precisa: o "Voltar" do controle
 * remoto (SidePanel e TvLanding) e o "a pessoa está digitando" (SidePanel e a
 * rolagem pelo teclado). Uma fonte só, para uma TV não fechar o painel com
 * uma tecla e deixar de sair do capítulo com a mesma.
 */

/*
 * O "Voltar" chega de jeitos diferentes: Escape e Backspace no navegador,
 * BrowserBack e GoBack em alguns controles, e o keyCode 10009 nas TVs
 * Samsung e 461 nas LG.
 */
const BACK_KEYS: ReadonlySet<string> = new Set([
  "Escape",
  "Backspace",
  "BrowserBack",
  "GoBack",
]);

const BACK_CODES: ReadonlySet<number> = new Set([10009, 461]);

const TYPING_TARGETS =
  "input, textarea, select, [role='slider'], [role='listbox'], " +
  "[role='radiogroup']";

/*
 * O foco está num lugar onde as teclas servem para digitar ou escolher? Aí
 * as setas e o Backspace pertencem a ele, e não aos atalhos da página.
 */
export function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target.matches(TYPING_TARGETS);
}

/*
 * A tecla é o "Voltar"? O Backspace só conta fora de um campo de texto, para
 * nada fechar enquanto a pessoa apaga uma letra.
 */
export function isBackKey(event: KeyboardEvent): boolean {
  if (event.key === "Backspace" && isTyping(event.target)) return false;
  return BACK_KEYS.has(event.key) || BACK_CODES.has(event.keyCode);
}
