import { PAGES } from "@/app/_shared/lib/pages";

/*
 * As versões do header:
 * - "landing": a pílula com as seções da landing (também nas rotas sem regra);
 * - "account": a pílula com as abas da conta (Minhas reservas, Pagamentos);
 * - "brand": só a marca, para uma página que não deve levar a outro lugar.
 */
export type HeaderVersion = "landing" | "account" | "brand";

/*
 * Uma tabela só decide o header de cada rota, no formato do settings-routes.
 * Casa pelo começo do caminho, então "/minhas-reservas/" e "/pagamentos/x"
 * ficam com a versão da página-mãe.
 */
const ROUTES = [
  { match: PAGES.myBookings, version: "account" },
  { match: PAGES.payments, version: "account" },
  { match: PAGES.resetPassword, version: "brand" },
] as const satisfies readonly { match: string; version: HeaderVersion }[];

export function getHeaderVersion(pathname: string): HeaderVersion {
  return ROUTES.find((route) => pathname.startsWith(route.match))?.version ?? "landing";
}

/*
 * O círculo da conta aparece na landing exata ("/") e nas páginas da conta.
 * Não basta "versão landing": /acomodacoes usa esse header e fica sem conta.
 */
export function showsAccount(pathname: string): boolean {
  return pathname === "/" || getHeaderVersion(pathname) === "account";
}
