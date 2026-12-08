import { afterEach, describe, expect, it, vi } from "vitest";

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("@/app/_shared/lib/api/core/client", () => ({
  client: { GET: get, POST: post },
}));

import {
  BOOKINGS_PAGE_SIZE,
  cancelBooking,
  createBooking,
  fetchBookings,
  fetchNextBooking,
  toBooking,
} from "./bookings";

const API_BOOKING = {
  id: "0199a3c4-5e6f-7a8b-9c0d-1e2f3a4b5c6d",
  status: "PENDENTE",
  data_check_in: "2026-12-20",
  data_check_out: "2026-12-24",
  quantidade_hospedes: 2,
  diaria_contratada: "8700.00",
  valor_total: "34800.00",
  tipo_acomodacao: {
    codigo: "suite-falesia",
    nome: "Suíte Falésia",
    foto_url: "/photos/suite-cliff.webp",
  },
} as const;

const CANCELLED_API_BOOKING = { ...API_BOOKING, status: "CANCELADA" } as const;

afterEach(() => {
  get.mockReset();
  post.mockReset();
});

describe("toBooking", () => {
  it("troca os nomes da API pelos da tela e o dinheiro por número", () => {
    expect(toBooking(API_BOOKING)).toEqual({
      id: API_BOOKING.id,
      status: "PENDENTE",
      checkIn: "2026-12-20",
      checkOut: "2026-12-24",
      guests: 2,
      nightlyRate: 8700,
      total: 34800,
      accommodation: {
        code: "suite-falesia",
        name: "Suíte Falésia",
        photoUrl: "/photos/suite-cliff.webp",
      },
    });
  });

  it("guarda as datas como vieram, sem passar por Date (sem fuso)", () => {
    const booking = toBooking(API_BOOKING);

    expect(booking.checkIn).toBe("2026-12-20");
    expect(booking.checkOut).toBe("2026-12-24");
  });
});

describe("fetchBookings", () => {
  it("pede a primeira página sem cursor e devolve o cursor da seguinte", async () => {
    get.mockResolvedValue({
      data: { itens: [API_BOOKING], proximo_cursor: "abc" },
      response: { status: 200 },
    });

    const page = await fetchBookings();

    expect(get).toHaveBeenCalledWith("/api/reservas", {
      params: { query: { tamanho: BOOKINGS_PAGE_SIZE } },
    });
    expect(page.bookings).toHaveLength(1);
    expect(page.nextCursor).toBe("abc");
  });

  it("manda o cursor para pedir a página seguinte", async () => {
    get.mockResolvedValue({ data: { itens: [], proximo_cursor: null }, response: { status: 200 } });

    expect(await fetchBookings("abc")).toEqual({ bookings: [], nextCursor: null });
    expect(get).toHaveBeenCalledWith("/api/reservas", {
      params: { query: { tamanho: BOOKINGS_PAGE_SIZE, cursor: "abc" } },
    });
  });

  it("aceita outro tamanho de página para quem precisa de mais de uma vez", async () => {
    get.mockResolvedValue({ data: { itens: [], proximo_cursor: null }, response: { status: 200 } });

    await fetchBookings(null, 50);

    expect(get).toHaveBeenCalledWith("/api/reservas", { params: { query: { tamanho: 50 } } });
  });

  describe("cancelBooking", () => {
    it("manda o id no caminho e converte a reserva atualizada", async () => {
      post.mockResolvedValue({
        data: CANCELLED_API_BOOKING,
        response: { status: 200 },
      });

      expect(await cancelBooking(API_BOOKING.id)).toEqual({
        ok: true,
        booking: toBooking(CANCELLED_API_BOOKING),
      });
      expect(post).toHaveBeenCalledWith(
        "/api/reservas/{reserva_id}/cancelar",
        { params: { path: { reserva_id: API_BOOKING.id } } },
      );
    });

    it.each([404, 409])("devolve o detalhe da API para HTTP %i", async (status) => {
      post.mockResolvedValue({
        error: { detail: "Prazo de cancelamento encerrado. Fale com a recepção." },
        response: { status },
      });

      expect(await cancelBooking(API_BOOKING.id)).toEqual({
        ok: false,
        message: "Prazo de cancelamento encerrado. Fale com a recepção.",
        status,
      });
    });

    it.each([404, 409])("mantém o status HTTP %i sem detalhe da API", async (status) => {
      post.mockResolvedValue({ error: {}, response: { status } });

      expect(await cancelBooking(API_BOOKING.id)).toEqual({
        ok: false,
        message: "Não foi possível cancelar a reserva. Tente de novo.",
        status,
      });
    });

    it("401 depois da renovação é sessão que terminou, como na reserva", async () => {
      post.mockResolvedValue({ error: { detail: "Não autenticado." }, response: { status: 401 } });

      expect(await cancelBooking(API_BOOKING.id)).toEqual({
        ok: false,
        reason: "signedOut",
        message: "Sua sessão terminou. Entre de novo para cancelar.",
      });
    });

    it("usa a mensagem genérica para outros erros HTTP e falhas de rede", async () => {
      post.mockResolvedValue({
        error: { detail: "Erro interno." },
        response: { status: 500 },
      });
      await expect(cancelBooking(API_BOOKING.id)).resolves.toEqual({
        ok: false,
        message: "Não foi possível cancelar a reserva. Tente de novo.",
      });

      post.mockRejectedValue(new Error("offline"));
      await expect(cancelBooking(API_BOOKING.id)).resolves.toEqual({
        ok: false,
        message: "Não foi possível cancelar a reserva. Tente de novo.",
      });
    });
  });

  it("lança erro quando a resposta vem sem dados", async () => {
    get.mockResolvedValue({ error: { detail: "Não autenticado." }, response: { status: 401 } });

    await expect(fetchBookings()).rejects.toThrow("401");
  });
});

describe("fetchNextBooking", () => {
  it("200: devolve a próxima estadia no formato da tela", async () => {
    get.mockResolvedValue({ data: API_BOOKING, response: { status: 200 } });

    expect(await fetchNextBooking()).toEqual(toBooking(API_BOOKING));
    expect(get).toHaveBeenCalledWith("/api/reservas/proxima");
  });

  it("204: sem estadia marcada devolve null", async () => {
    get.mockResolvedValue({ data: undefined, response: { status: 204 } });

    expect(await fetchNextBooking()).toBeNull();
  });

  it("outro status vira erro", async () => {
    get.mockResolvedValue({ data: undefined, error: {}, response: { status: 500 } });

    await expect(fetchNextBooking()).rejects.toThrow("500");
  });
});

describe("createBooking", () => {
  const request = { code: "suite-falesia", checkIn: "2026-12-20", checkOut: "2026-12-24", guests: 2 };

  it("manda o pedido com os nomes da API", async () => {
    post.mockResolvedValue({ data: API_BOOKING, response: { status: 201 } });

    await createBooking(request);

    expect(post).toHaveBeenCalledWith("/api/reservas", {
      body: {
        codigo: "suite-falesia",
        data_check_in: "2026-12-20",
        data_check_out: "2026-12-24",
        quantidade_hospedes: 2,
      },
    });
  });

  it("201 devolve a reserva no formato da tela", async () => {
    post.mockResolvedValue({ data: API_BOOKING, response: { status: 201 } });

    expect(await createBooking(request)).toEqual({ ok: true, booking: toBooking(API_BOOKING) });
  });

  it("409 é indisponível; 401 é sessão que terminou", async () => {
    post.mockResolvedValue({ error: {}, response: { status: 409 } });
    expect(await createBooking(request)).toEqual({ ok: false, reason: "unavailable" });

    post.mockResolvedValue({ error: {}, response: { status: 401 } });
    expect(await createBooking(request)).toEqual({ ok: false, reason: "signedOut" });
  });

  it("422, 500 ou a rede caída viram erro, nunca sucesso", async () => {
    post.mockResolvedValue({ error: {}, response: { status: 422 } });
    expect(await createBooking(request)).toEqual({ ok: false, reason: "error" });

    post.mockResolvedValue({ error: {}, response: { status: 500 } });
    expect(await createBooking(request)).toEqual({ ok: false, reason: "error" });

    post.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await createBooking(request)).toEqual({ ok: false, reason: "error" });
  });
});
