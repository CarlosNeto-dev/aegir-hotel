import { client } from "../core/client";
import type { components } from "../core/schema";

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

export type CancelBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; message: string; status: 404 | 409 }
  | { ok: false; message: string; status?: never };

/* Uma página da lista. nextCursor é null na última. */
export type BookingsPage = { bookings: Booking[]; nextCursor: string | null };

/* Quantas reservas cada página traz (a API aceita de 1 a 50). */
export const BOOKINGS_PAGE_SIZE = 10;

const CANCEL_BOOKING_FALLBACK =
  "Não foi possível cancelar a reserva. Tente de novo.";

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
 * Qualquer resposta sem dados vira erro, para o hook mostrar "Tentar
 * novamente" em vez de uma lista vazia enganosa.
 */
export async function fetchBookings(cursor: string | null = null): Promise<BookingsPage> {
  const query = cursor ? { tamanho: BOOKINGS_PAGE_SIZE, cursor } : { tamanho: BOOKINGS_PAGE_SIZE };
  const { data, response } = await client.GET("/api/reservas", { params: { query } });
  if (!data) throw new Error(`As reservas responderam ${response.status}.`);
  return { bookings: data.itens.map(toBooking), nextCursor: data.proximo_cursor };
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
      return {
        ok: false,
        message:
          typeof error?.detail === "string"
            ? error.detail
            : CANCEL_BOOKING_FALLBACK,
        status: response.status,
      };
    }

    return { ok: false, message: CANCEL_BOOKING_FALLBACK };
  } catch {
    return { ok: false, message: CANCEL_BOOKING_FALLBACK };
  }
}
