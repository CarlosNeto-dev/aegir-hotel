/*
 * O header tem um foco visível de teclado dentro dele? Roda a cada quadro de
 * rolagem, então primeiro a pergunta barata: o foco está no header? Quase
 * nunca está, e aí nenhum seletor é consultado (o querySelector de
 * :focus-visible forçava um recálculo de estilo por quadro, logo depois do
 * data-moving). Só o elemento com foco pode ter :focus-visible. Num navegador
 * sem esse seletor (TVs e celulares antigos), o matches lança erro; aí vale
 * qualquer foco dentro do header.
 */
export function hasVisibleFocus(header: HTMLElement | null): boolean {
  const active = document.activeElement;
  if (!header || !active || !header.contains(active)) return false;

  try {
    return active.matches(":focus-visible");
  } catch {
    return true;
  }
}
