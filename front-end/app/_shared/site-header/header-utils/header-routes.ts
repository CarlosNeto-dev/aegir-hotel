import { PAGES, codeFromAddress } from "@/app/_shared/lib/pages";

/*
 * As versões do header:
 * - "landing": a pílula com as seções da landing (também nas rotas sem regra);
 * - "account": a pílula com as abas da conta (Minhas reservas, Dados da
 *   conta);
 * - "brand": só a marca, para uma página que não deve levar a outro lugar
 *   (redefinir a senha, o link do PIX, confirmar o e-mail);
 * - "booking": as etapas da reserva (Acomodações › a suíte escolhida).
 */
export type HeaderVersion = "landing" | "account" | "brand" | "booking";

/* Em que etapa da reserva a pessoa está: a lista ou a página de uma suíte. */
export type BookingStep = { step: "list" } | { step: "suite"; code: string };

/*
 * Uma tabela só decide o header de cada rota, no formato do settings-routes.
 * Casa pelo começo do caminho, então "/minhas-reservas/" e
 * "/dados-da-conta/x" ficam com a versão da página-mãe, e "/acomodacoes/<codigo>" com a da lista.
 */
const ROUTES = [
  { match: PAGES.myBookings, version: "account" },
  { match: PAGES.accountData, version: "account" },
  { match: PAGES.resetPassword, version: "brand" },
  { match: PAGES.pix, version: "brand" },
  { match: PAGES.confirmEmail, version: "brand" },
  { match: PAGES.accommodations, version: "booking" },
] as const satisfies readonly { match: string; version: HeaderVersion }[];

export function getHeaderVersion(pathname: string): HeaderVersion {
  return ROUTES.find((route) => pathname.startsWith(route.match))?.version ?? "landing";
}

/*
 * O círculo da conta aparece na landing exata ("/"), nas páginas da conta e
 * nas da reserva (para reservar, a pessoa entra na conta). Não basta "versão
 * landing": uma rota desconhecida usa esse header e fica sem conta.
 */
export function showsAccount(pathname: string): boolean {
  const version = getHeaderVersion(pathname);
  return pathname === "/" || version === "account" || version === "booking";
}

/*
 * A etapa vem do endereço: /acomodacoes é a lista; /acomodacoes/<codigo> é a
 * página daquela suíte. O código chega codificado no endereço e sai como texto.
 */
export function bookingStep(pathname: string): BookingStep {
  const rest = pathname.slice(PAGES.accommodations.length).replace(/^\/+|\/+$/g, "");
  return rest ? { step: "suite", code: codeFromAddress(rest) } : { step: "list" };
}
