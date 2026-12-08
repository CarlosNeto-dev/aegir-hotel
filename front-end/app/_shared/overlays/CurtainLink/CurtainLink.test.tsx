// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { router, nav } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  nav: { followWithCurtain: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/_shared/lib/section-nav", () => nav);

import CurtainLink from "./CurtainLink";

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
  nav.followWithCurtain.mockReset();
});

afterEach(cleanup);

describe("CurtainLink", () => {
  it("é um link de verdade: o endereço fica no href (abrir em outra aba continua valendo)", () => {
    render(<CurtainLink href="/minhas-reservas">Minhas reservas</CurtainLink>);
    expect(screen.getByRole("link", { name: "Minhas reservas" }).getAttribute("href")).toBe("/minhas-reservas");
  });

  it("o clique passa pela cortina com o nome da página de destino", () => {
    render(<CurtainLink href="/dados-da-conta">Dados</CurtainLink>);
    fireEvent.click(screen.getByRole("link", { name: "Dados" }));

    const [, href, label, push] = nav.followWithCurtain.mock.calls[0];
    expect(href).toBe("/dados-da-conta");
    expect(label).toBe("Dados da conta");
    push("/dados-da-conta");
    expect(router.push).toHaveBeenCalledWith("/dados-da-conta");
  });

  it("um nome dado (o da suíte) vence o da página", () => {
    render(
      <CurtainLink href="/acomodacoes/villa-enseada" label="Villa Enseada">
        Ver a suíte
      </CurtainLink>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Ver a suíte" }));
    expect(nav.followWithCurtain.mock.calls[0][2]).toBe("Villa Enseada");
  });

  it("com replace, a troca não deixa a página antiga no histórico", () => {
    render(
      <CurtainLink href="/" replace>
        Início
      </CurtainLink>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Início" }));
    nav.followWithCurtain.mock.calls[0][3]("/");
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("o onClick de quem usa roda antes (fechar um menu); se ele segurar o clique, a cortina não entra", () => {
    const close = vi.fn();
    render(
      <CurtainLink href="/acomodacoes" onClick={close}>
        Reservar
      </CurtainLink>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Reservar" }));
    expect(close).toHaveBeenCalled();
    expect(nav.followWithCurtain).toHaveBeenCalledTimes(1);

    cleanup();
    render(
      <CurtainLink href="/acomodacoes" onClick={(event) => event.preventDefault()}>
        Reservar
      </CurtainLink>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Reservar" }));
    expect(nav.followWithCurtain).toHaveBeenCalledTimes(1);
  });
});
