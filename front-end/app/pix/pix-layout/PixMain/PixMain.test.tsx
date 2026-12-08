// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";

const { confirmPixPayment } = vi.hoisted(() => ({ confirmPixPayment: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/payments", () => ({ confirmPixPayment }));

import PixMain from "./PixMain";

const CONFIRMED: Booking = {
  id: "r1",
  status: "CONFIRMADA",
  checkIn: "2026-12-20",
  checkOut: "2026-12-24",
  guests: 2,
  nightlyRate: 8700,
  total: 34800,
  accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/suite-cliff.webp" },
};

/* Aperta "Confirmar pagamento" e espera a resposta. */
async function confirm(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Confirmar pagamento" }));
  });
}

afterEach(() => {
  cleanup();
  confirmPixPayment.mockReset();
  window.history.replaceState(null, "", "/");
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("PixMain", () => {
  it("recarregar a página depois de tirar o token ainda confirma com ele", async () => {
    window.history.replaceState(null, "", "/pix?token=abc");
    render(<PixMain token="abc" />);
    cleanup();

    /* O F5: o endereço já não tem o token, então o servidor manda "". */
    expect(window.location.search).toBe("");
    confirmPixPayment.mockResolvedValue({ ok: true, booking: CONFIRMED });
    render(<PixMain token="" />);

    expect(screen.queryByText("Link de pagamento inválido.")).toBeNull();
    await confirm();
    expect(confirmPixPayment).toHaveBeenCalledWith("abc");
  });

  it("um link novo na mesma aba vale mais que o token guardado", async () => {
    render(<PixMain token="antigo" />);
    cleanup();
    confirmPixPayment.mockResolvedValue({ ok: true, booking: CONFIRMED });
    render(<PixMain token="novo" />);

    await confirm();
    expect(confirmPixPayment).toHaveBeenCalledWith("novo");
  });

  it("sem sessionStorage (bloqueado pelo navegador), o link ainda funciona", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    confirmPixPayment.mockResolvedValue({ ok: true, booking: CONFIRMED });
    render(<PixMain token="abc" />);

    await confirm();
    expect(confirmPixPayment).toHaveBeenCalledWith("abc");
    cleanup();

    render(<PixMain token="" />);
    expect(screen.getByText("Link de pagamento inválido.")).toBeTruthy();
  });

  it("sem token e sem nada guardado, a frase de link inválido não rouba o foco ao abrir", () => {
    render(<PixMain token="" />);

    expect(screen.getByText("Link de pagamento inválido.")).toBeTruthy();
    expect(document.activeElement).toBe(document.body);
  });

  it("tira o token do endereço ao abrir, sem perder o resto, e ainda confirma com ele", async () => {
    window.history.replaceState({ kept: true }, "", "/pix?token=abc&origem=qr#topo");
    confirmPixPayment.mockResolvedValue({ ok: true, booking: CONFIRMED });
    render(<PixMain token="abc" />);

    expect(window.location.pathname).toBe("/pix");
    expect(window.location.search).toBe("?origem=qr");
    expect(window.location.hash).toBe("#topo");
    expect(window.history.state).toEqual({ kept: true });

    await confirm();
    expect(confirmPixPayment).toHaveBeenCalledWith("abc");
  });

  it("um endereço sem token fica como está", () => {
    window.history.replaceState(null, "", "/pix?origem=qr");
    const replace = vi.spyOn(window.history, "replaceState");
    render(<PixMain token="" />);

    expect(replace).not.toHaveBeenCalled();
    expect(window.location.search).toBe("?origem=qr");
  });

  it("com token, mostra o título e o botão, e não pergunta nada antes do clique", () => {
    render(<PixMain token="abc" />);

    expect(screen.getByRole("heading", { level: 1, name: "Pagamento PIX" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirmar pagamento" })).toBeTruthy();
    expect(confirmPixPayment).not.toHaveBeenCalled();
  });

  it("sem token, diz que o link é inválido e não oferece um botão que não faria nada", () => {
    render(<PixMain token="" />);

    expect(screen.getByText("Link de pagamento inválido.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar pagamento" })).toBeNull();
  });

  it("confirmado: a frase, a reserva e o caminho para Minhas reservas, com o foco na frase", async () => {
    confirmPixPayment.mockResolvedValue({ ok: true, booking: CONFIRMED });
    render(<PixMain token="abc" />);

    await confirm();

    expect(confirmPixPayment).toHaveBeenCalledWith("abc");
    const done = screen.getByText("Pagamento confirmado.");
    expect(document.activeElement).toBe(done);
    expect(screen.getByText("Suíte Falésia")).toBeTruthy();
    expect(screen.getByText("20 → 24 dez · R$ 34.800")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver minhas reservas" }).getAttribute("href")).toBe("/minhas-reservas");
    expect(screen.queryByRole("button", { name: "Confirmar pagamento" })).toBeNull();
  });

  it("link inválido (404): a frase, sem o botão", async () => {
    confirmPixPayment.mockResolvedValue({ ok: false, reason: "invalid", message: "Link de pagamento inválido." });
    render(<PixMain token="x" />);

    await confirm();

    expect(screen.getByRole("alert").textContent).toBe("Link de pagamento inválido.");
    expect(screen.queryByRole("button", { name: "Confirmar pagamento" })).toBeNull();
  });

  it("recusado (409): a frase da API, sem o botão", async () => {
    confirmPixPayment.mockResolvedValue({ ok: false, reason: "refused", message: "A reserva não está pendente." });
    render(<PixMain token="abc" />);

    await confirm();

    expect(screen.getByRole("alert").textContent).toBe("A reserva não está pendente.");
    expect(screen.queryByRole("button", { name: "Confirmar pagamento" })).toBeNull();
  });

  it("falha de rede: a frase e o botão para tentar de novo", async () => {
    confirmPixPayment.mockResolvedValue({
      ok: false,
      reason: "failed",
      message: "Não foi possível confirmar o pagamento. Tente de novo.",
    });
    render(<PixMain token="abc" />);

    await confirm();

    expect(screen.getByRole("alert").textContent).toBe("Não foi possível confirmar o pagamento. Tente de novo.");
    expect(screen.getByRole("button", { name: "Confirmar pagamento" })).toBeTruthy();
  });

  it("dois cliques seguidos confirmam uma vez só", async () => {
    confirmPixPayment.mockReturnValue(new Promise(() => {}));
    render(<PixMain token="abc" />);

    const button = screen.getByRole("button", { name: "Confirmar pagamento" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(confirmPixPayment).toHaveBeenCalledTimes(1);
    expect(button.textContent).toBe("Confirmando…");
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });
});
