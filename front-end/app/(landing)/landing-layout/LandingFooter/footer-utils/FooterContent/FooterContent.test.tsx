// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../CatalogProvider/CatalogProvider", () => ({
  useCatalog: () => ({ data: undefined }),
}));

vi.mock("../../../LandingMain/main-utils/PhotoFragment/PhotoFragment", () => ({
  default: () => null,
}));

vi.mock("../FooterInfo/FooterInfo", () => ({ default: () => null }));
vi.mock("@/app/_shared/site-header/header-utils/SectionLink/SectionLink", () => ({
  default: () => null,
}));

import FooterContent from "./FooterContent";

afterEach(cleanup);

describe("FooterContent", () => {
  it("shows the shared cancellation window in its closing copy", () => {
    render(<FooterContent />);

    expect(
      screen.getByText(/cancelamento sem custo até 72 horas antes do check-in/),
    ).toBeTruthy();
  });
});
