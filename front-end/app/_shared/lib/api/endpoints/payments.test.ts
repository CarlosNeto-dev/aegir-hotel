import { afterEach, describe, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));

vi.mock("@/app/_shared/lib/api/core/client", () => ({ client: { POST: post } }));

import { confirmPixPayment, requestPixPayment } from "./payments";

const API_PIX = {
  link: "http://localhost:5173/pix?token=abc",
  qr_code: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
  valor: "34800.00",
  expira_em: "2026-12-05T18:30:00Z",
} as const;

const API_BOOKING = {
  id: "r1",
  status: "CONFIRMADA",
  data_check_in: "2026-12-20",
  data_check_out: "2026-12-24",
  quantidade_hospedes: 2,
  diaria_contratada: "8700.00",
  valor_total: "34800.00",
  tipo_acomodacao: { codigo: "suite-falesia", nome: "Suíte Falésia", foto_url: "/photos/suite-cliff.webp" },
} as const;

function answer(status: number, body?: unknown) {
  const ok = status >= 200 && status < 300;
  return { data: ok ? body : undefined, error: ok ? undefined : body, response: { status } };
}

afterEach(() => {
  post.mockReset();
});

describe("requestPixPayment", () => {
  it("200: o QR code, o link, o total em número e quando vence", async () => {
    post.mockResolvedValue(answer(200, API_PIX));

    const result = await requestPixPayment("r1");

    expect(post).toHaveBeenCalledWith("/api/reservas/{reserva_id}/pix", { params: { path: { reserva_id: "r1" } } });
    expect(result).toEqual({
      ok: true,
      payment: { link: API_PIX.link, qrCode: API_PIX.qr_code, total: 34800, expiresAt: API_PIX.expira_em },
    });
  });

  it("404 e 409 trazem a frase da API", async () => {
    post.mockResolvedValue(answer(409, { detail: "A reserva não está pendente." }));

    expect(await requestPixPayment("r1")).toEqual({ ok: false, message: "A reserva não está pendente." });
  });

  it("401 depois da renovação é sessão que terminou, como na reserva", async () => {
    post.mockResolvedValue(answer(401, { detail: "Não autenticado." }));

    expect(await requestPixPayment("r1")).toEqual({
      ok: false,
      reason: "signedOut",
      message: "Sua sessão terminou. Entre de novo para pagar.",
    });
  });

  it("sem frase, ou com a rede caída, a frase da tela", async () => {
    const fallback = { ok: false, message: "Não foi possível gerar o QR code. Tente de novo." };

    post.mockResolvedValueOnce(answer(500, {}));
    expect(await requestPixPayment("r1")).toEqual(fallback);

    post.mockRejectedValueOnce(new TypeError("rede"));
    expect(await requestPixPayment("r1")).toEqual(fallback);
  });
});

describe("confirmPixPayment", () => {
  it("200: a reserva confirmada, já no formato da tela", async () => {
    post.mockResolvedValue(answer(200, API_BOOKING));

    const result = await confirmPixPayment("abc");

    expect(post).toHaveBeenCalledWith("/api/pagamentos/pix/confirmar", { body: { token: "abc" } });
    expect(result.ok && result.booking.accommodation.name).toBe("Suíte Falésia");
    expect(result.ok && result.booking.status).toBe("CONFIRMADA");
  });

  it("404 é um link inválido", async () => {
    post.mockResolvedValue(answer(404, { detail: "Pagamento PIX não encontrado." }));

    expect(await confirmPixPayment("x")).toEqual({ ok: false, reason: "invalid", message: "Link de pagamento inválido." });
  });

  it("409 é uma recusa, com a frase da API", async () => {
    post.mockResolvedValue(answer(409, { detail: "A reserva não está pendente." }));

    expect(await confirmPixPayment("abc")).toEqual({ ok: false, reason: "refused", message: "A reserva não está pendente." });
  });

  it("outro erro, ou a rede caída, pede para tentar de novo", async () => {
    const failed = { ok: false, reason: "failed", message: "Não foi possível confirmar o pagamento. Tente de novo." };

    post.mockResolvedValueOnce(answer(500, {}));
    expect(await confirmPixPayment("abc")).toEqual(failed);

    post.mockRejectedValueOnce(new TypeError("rede"));
    expect(await confirmPixPayment("abc")).toEqual(failed);
  });

  it("sem token não pergunta à API", async () => {
    expect(await confirmPixPayment("")).toEqual({ ok: false, reason: "invalid", message: "Link de pagamento inválido." });
    expect(post).not.toHaveBeenCalled();
  });
});
