// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const catalog = vi.hoisted(() => ({ data: null as [] | null, error: false, loading: true, retry: () => {} }));

vi.mock("@/app/_shared/lib/api/hooks/useAccommodationTypes", () => ({
  useAccommodationTypes: () => catalog,
}));

import BookingMain from "./BookingMain";

/* jsdom não tem matchMedia, e um módulo da página o lê ao ser importado: o falso entra antes do import e de novo a cada teste. */
const fakeMatchMedia = vi.hoisted(() => {
  const fake = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  globalThis.matchMedia = fake as unknown as typeof matchMedia;
  return fake;
});

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(cleanup);

describe("BookingMain", () => {
  it("enquanto o catálogo carrega, a página ainda não está pronta para a cortina descer", () => {
    Object.assign(catalog, { data: null, loading: true });
    render(<BookingMain initialCode="villa-enseada" />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("loading");
  });

  it("quando o catálogo chega (mesmo vazio ou com erro), marca pronto", () => {
    Object.assign(catalog, { data: [], loading: false });
    render(<BookingMain initialCode="villa-enseada" />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("ready");
  });
});
