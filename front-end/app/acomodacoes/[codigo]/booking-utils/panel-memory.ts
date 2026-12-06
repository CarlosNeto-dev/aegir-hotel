/* Os dois painéis de detalhe da página da suíte (/acomodacoes/<codigo>). */
export type PanelId = "amenities" | "rules";

/*
 * A chave guarda a lista dos painéis que a pessoa já fechou neste navegador.
 * Não vai para a conta: é só "já vi a explicação", e vale por aparelho.
 */
export const PANEL_KEY = "booking:seen-panels";

/*
 * A seção (índice da foto) onde cada painel mora: a 2ª mostra o que a suíte
 * tem, a 3ª o percurso e as regras. Uma suíte com menos fotos põe o que
 * sobra na última seção, para nenhum painel sumir.
 */
export function panelOwners(sections: number): Record<PanelId, number> {
  const last = Math.max(sections - 1, 0);
  return { amenities: Math.min(1, last), rules: Math.min(2, last) };
}

/*
 * Lê a lista sem confiar no que está lá: um valor estragado, ou um storage
 * bloqueado (modo privado, política do navegador), vira "nada visto". O
 * pior caso é o painel abrir de novo, nunca a página quebrar.
 */
function readSeen(): PanelId[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(PANEL_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is PanelId => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/* O painel já foi fechado alguma vez neste navegador? */
export function wasSeen(id: PanelId): boolean {
  return readSeen().includes(id);
}

/* Marca o painel como visto; sem storage, só não lembra. */
export function markSeen(id: PanelId): void {
  const seen = readSeen();
  if (seen.includes(id)) return;

  try {
    localStorage.setItem(PANEL_KEY, JSON.stringify([...seen, id]));
  } catch {
    // Storage bloqueado: o painel volta a abrir na próxima visita, e tudo bem.
  }
}
