import { apiDetail } from "@/app/_shared/lib/api/core/api-detail";
import { client } from "@/app/_shared/lib/api/core/client";
import { toBooking, type Booking } from "./bookings";

/*
 * O PIX de uma reserva no formato da tela. O QR code já vem pronto da API
 * (um SVG em data URL, direto no <img src>), o total vem como número para
 * formatar, e `expiresAt` diz até quando o mesmo link vale.
 */
export type PixPayment = { link: string; qrCode: string; total: number; expiresAt: string };

/*
 * O pedido do QR code já lido: a tela só mostra a frase quando falha.
 * "signedOut" é o 401 que sobrou depois da renovação da sessão, como na
 * reserva (createBooking).
 */
export type PixPaymentResult =
  | { ok: true; payment: PixPayment }
  | { ok: false; message: string; reason?: "signedOut" };

/*
 * A confirmação já lida. "invalid" é o link que não existe (404, ou sem
 * token), "refused" a recusa com a frase da API (409: a reserva não está
 * mais pendente, ou o link venceu) e "failed" todo o resto, rede incluída.
 */
export type PixConfirmResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: "invalid" | "refused" | "failed"; message: string };

const PIX_FALLBACK = "Não foi possível gerar o QR code. Tente de novo.";
const PIX_SIGNED_OUT = "Sua sessão terminou. Entre de novo para pagar.";
const INVALID_LINK = "Link de pagamento inválido.";
const CONFIRM_FALLBACK = "Não foi possível confirmar o pagamento. Tente de novo.";

/*
 * Gera (ou devolve, enquanto vale) o PIX de uma reserva pendente de quem
 * está logado. A API decide se ainda dá para pagar: o 404 e o 409 trazem a
 * frase dela.
 */
export async function requestPixPayment(bookingId: string): Promise<PixPaymentResult> {
  try {
    const { data, error, response } = await client.POST("/api/reservas/{reserva_id}/pix", {
      params: { path: { reserva_id: bookingId } },
    });
    if (data) {
      return {
        ok: true,
        payment: { link: data.link, qrCode: data.qr_code, total: Number(data.valor), expiresAt: data.expira_em },
      };
    }
    if (response.status === 401) return { ok: false, reason: "signedOut", message: PIX_SIGNED_OUT };
    const known = response.status === 404 || response.status === 409;
    return { ok: false, message: known ? apiDetail(error, PIX_FALLBACK) : PIX_FALLBACK };
  } catch {
    return { ok: false, message: PIX_FALLBACK };
  }
}

/*
 * Confirma o pagamento pelo token do link. Não precisa de sessão: o token é
 * a credencial, e o link pode abrir em outro aparelho. Volta a reserva já
 * confirmada, para a página dizer qual foi.
 */
export async function confirmPixPayment(token: string): Promise<PixConfirmResult> {
  if (!token) return { ok: false, reason: "invalid", message: INVALID_LINK };

  try {
    const { data, error, response } = await client.POST("/api/pagamentos/pix/confirmar", { body: { token } });
    if (data) return { ok: true, booking: toBooking(data) };
    if (response.status === 404) return { ok: false, reason: "invalid", message: INVALID_LINK };
    if (response.status === 409) return { ok: false, reason: "refused", message: apiDetail(error, CONFIRM_FALLBACK) };
    return { ok: false, reason: "failed", message: CONFIRM_FALLBACK };
  } catch {
    return { ok: false, reason: "failed", message: CONFIRM_FALLBACK };
  }
}
