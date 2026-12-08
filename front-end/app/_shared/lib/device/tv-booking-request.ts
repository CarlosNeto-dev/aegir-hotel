import { PREVIEW_HASH } from "./tv-detect";

/*
 * Na TV a reserva mora na landing (o modo reserva do TvLanding). Quem chega
 * por /acomodacoes ou /acomodacoes/<codigo> deixa aqui o pedido e troca para
 * a landing, que o lê uma vez. code = null: abrir "Onde dormir".
 */
export type TvBookingRequest = { code: string | null };

/*
 * Uma variável do módulo, e não o endereço: o #tv continua sendo só a prévia,
 * e um F5 na landing não reabre uma reserva antiga. Ela vive enquanto a aba
 * vive, porque a troca de página do App Router não recarrega os módulos.
 */
let pending: TvBookingRequest | null = null;

/* Guarda o pedido antes da troca para a landing; um pedido novo substitui o antigo. */
export function requestTvBooking(request: TvBookingRequest): void {
  pending = request;
}

/* Lê e apaga: o pedido vale uma vez só. */
export function takeTvBookingRequest(): TvBookingRequest | null {
  const request = pending;
  pending = null;
  return request;
}

/* A landing, mantendo a prévia da TV (#tv) se ela estava ligada. */
export function tvHomeHref(hash: string): string {
  return hash === PREVIEW_HASH ? `/${PREVIEW_HASH}` : "/";
}

/*
 * Um link do site, mantendo a prévia da TV (#tv) na próxima página. O #seção
 * do link sai: na prévia a landing é o coverflow, sem as seções da página
 * longa. Sem a prévia, o endereço fica como veio.
 */
export function keepTvPreview(href: string, hash: string): string {
  if (hash !== PREVIEW_HASH) return href;
  return `${href.split("#")[0]}${PREVIEW_HASH}`;
}
