/*
 * Os endereços das páginas do site (não das seções da landing). Uma fonte só:
 * o header, as seções, o rodapé e os Ajustes leem daqui, e renomear uma rota
 * muda um lugar.
 */
export const PAGES = {
  accommodations: "/acomodacoes",
  myBookings: "/minhas-reservas",
  payments: "/pagamentos",
  resetPassword: "/redefinir-senha",
} as const;

/*
 * Todo "Reservar" do site leva à página das acomodações, que lista os tipos
 * da API. É uma página, não uma seção: use com o Link do Next, nunca com o
 * SectionLink.
 */
export const CTA = { label: "Reservar", href: PAGES.accommodations } as const;
