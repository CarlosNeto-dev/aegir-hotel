// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { path, header } = vi.hoisted(() => ({
  path: { current: "/" },
  header: { hidden: false, locked: null as boolean | null },
}));

vi.mock("next/navigation", () => ({ usePathname: () => path.current }));
vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({ usePanels: () => ({ layer: null }) }));
vi.mock("@/app/_shared/site-header/header-hooks/useHeaderHidden", () => ({
  useHeaderHidden: (_ref: unknown, locked: boolean) => {
    header.locked = locked;
    return header.hidden;
  },
}));

/* Cada peça vira uma etiqueta: aqui o assunto é qual peça aparece em cada rota. */
function stub(name: string) {
  return {
    default: (props: { version?: string }) =>
      createElement("div", { "data-testid": props.version ? `${name}:${props.version}` : name }),
  };
}
vi.mock("@/app/_shared/site-header/SiteHeaderDesktop/SiteHeaderDesktop", () => stub("desktop"));
vi.mock("@/app/_shared/site-header/SiteHeaderTv/SiteHeaderTv", () => stub("tv"));
vi.mock("@/app/_shared/site-header/SiteHeaderMobile/SiteHeaderMobile", () => stub("mobile"));
vi.mock("@/app/_shared/site-header/SiteHeaderMobileAccount/SiteHeaderMobileAccount", () => stub("mobile-account"));
vi.mock("@/app/_shared/site-header/SiteHeaderBooking/SiteHeaderBooking", () => stub("booking"));
vi.mock("@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand", () => stub("brand"));
vi.mock("@/app/_shared/site-header/header-utils/HeaderAccount/HeaderAccount", () => stub("account"));

import SiteHeaderLayout from "./SiteHeaderLayout";

afterEach(() => {
  cleanup();
  path.current = "/";
  header.hidden = false;
  header.locked = null;
});

function pieces() {
  return Array.from(screen.getByRole("banner").querySelectorAll("[data-testid]"), (element) =>
    element.getAttribute("data-testid"),
  );
}

describe("SiteHeaderLayout", () => {
  it.each([
    ["/", "landing", ["desktop", "tv", "mobile"]],
    ["/acomodacoes", "booking", ["booking"]],
    ["/acomodacoes/villa-enseada", "booking", ["booking"]],
    ["/minhas-reservas", "account", ["desktop:account", "mobile-account"]],
    ["/dados-da-conta", "account", ["desktop:account", "mobile-account"]],
    ["/redefinir-senha", "brand", ["brand"]],
    ["/pix", "brand", ["brand"]],
    ["/confirmar-email", "brand", ["brand"]],
  ])("em %s usa a versão %s", (pathname, version, expected) => {
    path.current = pathname;
    const { container } = render(<SiteHeaderLayout />);

    expect(container.firstElementChild?.getAttribute("data-version")).toBe(version);
    expect(pieces()).toEqual(expected);
  });

  it("sem painel aberto, o header pode sumir e marca data-hidden", () => {
    header.hidden = true;
    const { container } = render(<SiteHeaderLayout />);

    expect(header.locked).toBe(false);
    expect(container.firstElementChild?.hasAttribute("data-hidden")).toBe(true);
  });

  it("à vista, o header não leva data-hidden", () => {
    const { container } = render(<SiteHeaderLayout />);

    expect(container.firstElementChild?.hasAttribute("data-hidden")).toBe(false);
  });
});
