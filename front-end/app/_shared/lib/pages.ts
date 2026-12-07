/*
 * Os endereços das páginas do site (não das seções da landing). Uma fonte só:
 * o header, as seções, o rodapé e os Ajustes leem daqui, e renomear uma rota
 * muda um lugar.
 */
export const PAGES = {
  accommodations: "/acomodacoes",
  myBookings: "/minhas-reservas",
  accountData: "/dados-da-conta",
  resetPassword: "/redefinir-senha",
  pix: "/pix",
  confirmEmail: "/confirmar-email",
} as const;

/*
 * O endereço da página de uma suíte: mora dentro de Acomodações, com o
 * código da API no fim. Um lugar só monta esse endereço (o trilho da lista,
 * o header da reserva e a própria página da suíte leem daqui).
 */
export function suitePage(code: string): string {
  return `${PAGES.accommodations}/${encodeURIComponent(code)}`;
}

/*
 * O caminho de volta: o código de uma suíte lido do endereço (o fim do
 * caminho ou o hash). Um endereço quebrado (um "%" solto, digitado à mão)
 * faria o decodeURIComponent lançar erro e derrubar a página; aqui ele volta
 * como veio, não acha suíte nenhuma, e a página abre normalmente.
 */
export function codeFromAddress(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/*
 * Todo "Reservar" do site leva à página das acomodações, que lista os tipos
 * da API. É uma página, não uma seção: use com o Link do Next, nunca com o
 * SectionLink.
 */
export const CTA = { label: "Reservar", href: PAGES.accommodations } as const;
