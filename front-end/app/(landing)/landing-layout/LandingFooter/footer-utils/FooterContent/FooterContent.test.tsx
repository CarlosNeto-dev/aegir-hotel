// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));

vi.mock("@/app/_shared/catalog/CatalogProvider/useCatalog", () => ({
  useCatalog: () => ({ data: undefined }),
}));

vi.mock("@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment", () => ({
  default: () => null,
}));

vi.mock("@/app/(landing)/landing-layout/LandingFooter/footer-utils/FooterInfo/FooterInfo", () => ({ default: () => null }));
vi.mock("@/app/_shared/site-header/header-utils/SectionLink/SectionLink", () => ({
  default: () => null,
}));

import FooterContent from "./FooterContent";

afterEach(cleanup);

describe("FooterContent", () => {
  it("shows the shared cancellation window in its closing copy", () => {
    render(<FooterContent />);

    screen.getByText(/cancelamento sem custo até 72 horas antes do check-in/);
  });
});
