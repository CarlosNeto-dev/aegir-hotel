import { apiDetail } from "@/app/_shared/lib/api/core/api-detail";
import { client } from "@/app/_shared/lib/api/core/client";
import type { components } from "@/app/_shared/lib/api/core/schema";

type ApiBooking = components["schemas"]["Reserva"];

/* Os status como a API manda. A tela troca cada um por um rótulo em português. */
export type BookingStatus = components["schemas"]["StatusReserva"];

/*
 * Uma reserva no formato da tela (nomes em inglês, dinheiro como número).
 * As datas continuam como a API manda, "AAAA-MM-DD": um dia de calendário
 * não tem fuso, e new Date("AAAA-MM-DD") o leria como meia-noite em UTC,
 * que no Brasil ainda é o dia anterior.
 */
export type Booking = {
  id: string;
  status: BookingStatus;
  checkIn: string;
  checkOut: string;
  guests: number;
  nightlyRate: number;
  total: number;
  accommodation: { code: string; name: string; photoUrl: string };
};

/*
 * O cancelamento já lido. O status só vem no 404 e no 409, as recusas que
 * dizem algo sobre a própria reserva; "signedOut" é o 401 que sobrou depois
 * da renovação da sessão, como na reserva (createBooking); sem nenhum dos
 * dois, foi rede ou servidor.
 */
export type CancelBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; message: string; status: 404 | 409; reason?: never }
  | { ok: false; message: string; reason: "signedOut"; status?: never }
  | { ok: false; message: string; status?: never; reason?: never };

/* Uma página da lista. nextCursor é null na última. */
export type BookingsPage = { bookings: Booking[]; nextCursor: string | null };

/* O pedido de uma reserva, com os nomes da tela. */
export type BookingRequest = { code: string; checkIn: string; checkOut: string; guests: number };

/*
 * A resposta já lida: a tela nunca olha o status HTTP. "unavailable" é o
 * 409 (não há suíte livre nessas datas), "signedOut" o 401 que sobrou depois
 * da renovação da sessão, e "error" todo o resto, rede caída incluída.
 */
export type BookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "unavailable" | "signedOut" | "error" };

/* Quantas reservas cada página traz (a API aceita de 1 a 50). */
export const BOOKINGS_PAGE_SIZE = 10;

/* O máximo que a API aceita numa página. */
export const BOOKINGS_MAX_PAGE_SIZE = 50;

const CANCEL_BOOKING_FALLBACK =
  "Não foi possível cancelar a reserva. Tente de novo.";

const CANCEL_SIGNED_OUT = "Sua sessão terminou. Entre de novo para cancelar.";

/*
 * A fronteira com a API. A diária e o total chegam como string decimal
 * ("8700.00") para não perder centavos no JSON; a tela precisa de número
 * para formatar.
 */
export function toBooking(api: ApiBooking): Booking {
  return {
    id: api.id,
    status: api.status,
    checkIn: api.data_check_in,
    checkOut: api.data_check_out,
    guests: api.quantidade_hospedes,
    nightlyRate: Number(api.diaria_contratada),
    total: Number(api.valor_total),
    accommodation: {
      code: api.tipo_acomodacao.codigo,
      name: api.tipo_acomodacao.nome,
      photoUrl: api.tipo_acomodacao.foto_url,
    },
  };
}

/*
 * Uma página das reservas do cliente logado, da mais recente para a mais
 * antiga. Sem cursor, a primeira; com o nextCursor da anterior, a seguinte.
 * O tamanho muda só para quem precisa de mais de uma vez (o painel pede
 * 50 para contar). Qualquer resposta sem dados vira erro, para o hook
 * mostrar "Tentar novamente" em vez de uma lista vazia enganosa.
 */
export async function fetchBookings(
  cursor: string | null = null,
  size: number = BOOKINGS_PAGE_SIZE,
): Promise<BookingsPage> {
  const query = cursor ? { tamanho: size, cursor } : { tamanho: size };
  const { data, response } = await client.GET("/api/reservas", { params: { query } });
  if (!data) throw new Error(`As reservas responderam ${response.status}.`);
  return { bookings: data.itens.map(toBooking), nextCursor: data.proximo_cursor };
}

/*
 * A próxima estadia de quem está logado, para o lembrete do painel. O 204
 * não é erro: é a resposta "não há viagem marcada", e o painel fica como
 * sempre. Só outro status vira erro.
 */
export async function fetchNextBooking(): Promise<Booking | null> {
  const { data, response } = await client.GET("/api/reservas/proxima");
  if (response.status === 204) return null;
  if (!data) throw new Error(`A próxima estadia respondeu ${response.status}.`);
  return toBooking(data);
}

/*
 * Pede a reserva. Ela nasce PENDENTE na API; o valor que vale é o
 * valor_total que volta aqui, não a estimativa da tela.
 */
export async function createBooking(request: BookingRequest): Promise<BookingResult> {
  try {
    const { data, response } = await client.POST("/api/reservas", {
      body: {
        codigo: request.code,
        data_check_in: request.checkIn,
        data_check_out: request.checkOut,
        quantidade_hospedes: request.guests,
      },
    });
    if (data) return { ok: true, booking: toBooking(data) };
    if (response.status === 409) return { ok: false, reason: "unavailable" };
    if (response.status === 401) return { ok: false, reason: "signedOut" };
    return { ok: false, reason: "error" };
  } catch {
    return { ok: false, reason: "error" };
  }
}

/* A API decide se a reserva ainda pode ser cancelada. */
export async function cancelBooking(id: string): Promise<CancelBookingResult> {
  try {
    const { data, error, response } = await client.POST(
      "/api/reservas/{reserva_id}/cancelar",
      { params: { path: { reserva_id: id } } },
    );

    if (response.status === 200 && data) {
      return { ok: true, booking: toBooking(data) };
    }

    if (response.status === 404 || response.status === 409) {
      return { ok: false, message: apiDetail(error, CANCEL_BOOKING_FALLBACK), status: response.status };
    }

    if (response.status === 401) {
      return { ok: false, reason: "signedOut", message: CANCEL_SIGNED_OUT };
    }

    return { ok: false, message: CANCEL_BOOKING_FALLBACK };
  } catch {
    return { ok: false, message: CANCEL_BOOKING_FALLBACK };
  }
}
