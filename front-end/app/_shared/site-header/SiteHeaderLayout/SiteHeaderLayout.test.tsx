// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { path } = vi.hoisted(() => ({ path: { current: "/" } }));

vi.mock("next/navigation", () => ({ usePathname: () => path.current }));
vi.mock("../../panels/PanelProvider/PanelProvider", () => ({ usePanels: () => ({ layer: null }) }));
vi.mock("../header-hooks/useHeaderHidden", () => ({ useHeaderHidden: () => false }));

/* Cada peça vira uma etiqueta: aqui o assunto é qual peça aparece em cada rota. */
function stub(name: string) {
  return {
    default: (props: { version?: string }) =>
      createElement("div", { "data-testid": props.version ? `${name}:${props.version}` : name }),
  };
}
vi.mock("../SiteHeaderDesktop/SiteHeaderDesktop", () => stub("desktop"));
vi.mock("../SiteHeaderTV/SiteHeaderTV", () => stub("tv"));
vi.mock("../SiteHeaderMobile/SiteHeaderMobile", () => stub("mobile"));
vi.mock("../SiteHeaderMobileAccount/SiteHeaderMobileAccount", () => stub("mobile-account"));
vi.mock("../SiteHeaderBooking/SiteHeaderBooking", () => stub("booking"));
vi.mock("../header-utils/HeaderBrand/HeaderBrand", () => stub("brand"));
vi.mock("../header-utils/HeaderAccount/HeaderAccount", () => stub("account"));

import SiteHeaderLayout from "./SiteHeaderLayout";

afterEach(cleanup);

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
    ["/pagamentos", "account", ["desktop:account", "mobile-account"]],
    ["/redefinir-senha", "brand", ["brand"]],
  ])("em %s usa a versão %s", (pathname, version, expected) => {
    path.current = pathname;
    const { container } = render(<SiteHeaderLayout />);

    expect(container.firstElementChild?.getAttribute("data-version")).toBe(version);
    expect(pieces()).toEqual(expected);
  });
});
