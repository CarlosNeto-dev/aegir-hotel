/*
 * Enquanto a tela de carregamento cobre a página, o que está atrás dela não
 * pode receber o foco: o Tab andaria por links que ninguém vê. Marca inert
 * os irmãos da tela e os de cada pai dela até o <body> (o header mora fora
 * da página), e devolve como desfazer, tirando só o que marcou.
 *
 * Se outro dono mexe no inert de um marcado enquanto a tela está em cima
 * (a prop inert do React reescreve o atributo), o atributo passa a ser dele:
 * o desfazer deixa esse elemento como está, para não apagar o que ele quer.
 */
export function inertBehind(screen: HTMLElement): () => void {
  const marked = new Set<Element>();

  for (let node: Element = screen; node.parentElement && node !== document.body; node = node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || sibling.tagName === "SCRIPT" || sibling.hasAttribute("inert")) continue;
      sibling.setAttribute("inert", "");
      marked.add(sibling);
    }
  }

  // Observa só depois de marcar: os registros que chegam são de outros donos.
  const forget = (records: MutationRecord[]) => {
    for (const record of records) marked.delete(record.target as Element);
  };
  const observer = new MutationObserver(forget);
  for (const element of marked) observer.observe(element, { attributes: true, attributeFilter: ["inert"] });

  return () => {
    // O que ainda não foi entregue ao observador também conta.
    forget(observer.takeRecords());
    observer.disconnect();
    for (const element of marked) element.removeAttribute("inert");
    marked.clear();
  };
}
