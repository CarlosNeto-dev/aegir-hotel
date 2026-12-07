// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import { shardPath } from "@/app/_shared/lib/data/places";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import SuiteRail from "./SuiteRail";

const NAMES = [
  ["suite-falesia", "Suíte Falésia"],
  ["suite-falesia-piscina", "Suíte Falésia com Piscina"],
  ["villa-enseada", "Villa Enseada"],
  ["pavilhao-praia", "Pavilhão da Praia"],
  ["villa-familia", "Villa Família"],
  ["residencia-aegir", "Residência Aegir"],
] as const;

const SUITES = NAMES.map(([code, name]) =>
  withDetails({
    id: code,
    code,
    name,
    description: "",
    capacity: 2,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: [],
  } satisfies AccommodationType),
);

/* Os seis botões-foto, na ordem do catálogo: o nome sozinho, sem número (o contador já diz a posição). */
function railButtons(): HTMLElement[] {
  return NAMES.map(([, name]) => screen.getByRole("button", { name }));
}

afterEach(cleanup);

describe("SuiteRail", () => {
  it("mostra um botão por suíte, e só o ativo fica marcado", () => {
    render(<SuiteRail suites={SUITES} active={0} onSelect={() => {}} />);
    const buttons = railButtons();

    expect(buttons).toHaveLength(6);
    expect(buttons[0].getAttribute("aria-current")).toBe("true");
    expect(buttons.slice(1).every((button) => !button.hasAttribute("aria-current"))).toBe(true);
  });

  it("o clique escolhe a suíte", () => {
    const onSelect = vi.fn();
    render(<SuiteRail suites={SUITES} active={0} onSelect={onSelect} />);

    fireEvent.click(railButtons()[2]);

    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("a seta para a direita pede a próxima, e o foco vai junto quando a troca acontece", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<SuiteRail suites={SUITES} active={0} onSelect={onSelect} />);
    const buttons = railButtons();

    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
    expect(onSelect).toHaveBeenCalledWith(1);

    rerender(<SuiteRail suites={SUITES} active={1} onSelect={onSelect} />);
    expect(document.activeElement).toBe(railButtons()[1]);
  });

  it("o foco só anda quando a suíte ativa muda: uma troca recusada não o leva", () => {
    render(<SuiteRail suites={SUITES} active={0} onSelect={() => {}} />);
    const buttons = railButtons();

    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowRight" });

    expect(document.activeElement).toBe(buttons[0]);
  });

  it("durante uma troca as setas redondas avisam que estão paradas e não pedem nada", () => {
    const onSelect = vi.fn();
    render(<SuiteRail suites={SUITES} active={1} onSelect={onSelect} busy />);
    const next = screen.getByRole("button", { name: "Próxima suíte" });

    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Suíte anterior" }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(next);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("as setas redondas param nas pontas", () => {
    const { rerender } = render(<SuiteRail suites={SUITES} active={0} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "Suíte anterior" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Próxima suíte" }).getAttribute("aria-disabled")).toBe("false");

    rerender(<SuiteRail suites={SUITES} active={5} onSelect={() => {}} />);
    expect(screen.getByRole("button", { name: "Próxima suíte" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("no controle da TV a fileira fica com ◀ ▶, e a foto acesa é o ponto de partida", () => {
    render(<SuiteRail suites={SUITES} active={1} onSelect={() => {}} />);

    expect(screen.getByRole("list", { name: "Suítes" }).hasAttribute("data-arrows-x")).toBe(true);
    const starts = document.querySelectorAll("[data-tv-start]");
    expect(starts).toHaveLength(1);
    expect(starts[0].getAttribute("aria-current")).toBe("true");
  });

  it("com onOpen (a TV), o OK na foto acesa abre a suíte; nas outras, escolhe", () => {
    const onSelect = vi.fn();
    const onOpen = vi.fn();
    render(<SuiteRail suites={SUITES} active={1} onSelect={onSelect} onOpen={onOpen} />);

    fireEvent.click(screen.getByRole("button", { name: SUITES[1].name }));
    fireEvent.click(screen.getByRole("button", { name: SUITES[2].name }));

    expect(onOpen).toHaveBeenCalledWith(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it("o contador diz qual suíte de quantas", () => {
    render(<SuiteRail suites={SUITES} active={0} onSelect={() => {}} />);

    expect(screen.getByText("01 / 06")).toBeTruthy();
  });
  it("cada foto leva o recorte da sua suíte, para o formato Fragmentos dos Ajustes", () => {
    render(<SuiteRail suites={SUITES} active={0} onSelect={() => {}} />);

    railButtons().forEach((button, index) => {
      const thumb = button.firstElementChild as HTMLElement;
      const expected = shardPath(SUITES[index].details?.shard ?? shardFor(index));
      expect(thumb.style.getPropertyValue("--shard")).toBe(expected);
    });
  });

  it("clicar na seta da ponta não sai do catálogo", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<SuiteRail suites={SUITES} active={0} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Suíte anterior" }));

    rerender(<SuiteRail suites={SUITES} active={5} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima suíte" }));

    expect(onSelect).not.toHaveBeenCalled();
  });});
