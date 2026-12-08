// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import SuiteViewer from "./SuiteViewer";

/*
 * O jsdom não tem matchMedia, e o GSAP (importado pelo PhotoFragment) o lê já
 * ao carregar: o vi.hoisted roda antes dos imports.
 */
const fakeMatchMedia = vi.hoisted(() => {
  const fake = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  window.matchMedia = fake as unknown as typeof window.matchMedia;
  return fake;
});

function suite(code: string, name: string): ReturnType<typeof withDetails> {
  return withDetails({
    id: code,
    code,
    name,
    description: "",
    capacity: 2,
    nightlyRate: 12400,
    photoUrl: "/photos/suite-cliff.webp",
    amenities: [],
  } as unknown as AccommodationType);
}

const suites = [suite("suite-falesia", "Suíte Falésia"), suite("villa-enseada", "Villa Enseada")];

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SuiteViewer", () => {
  it("Reservar esta suíte leva à página da suíte aberta", () => {
    render(<SuiteViewer suites={suites} code="villa-enseada" onChange={() => {}} onClose={() => {}} />);

    fireEvent.click(screen.getByRole("tab", { name: "Para saber" }));

    const book = screen.getByRole("link", { name: /Reservar esta suíte/ });
    expect(book.getAttribute("href")).toBe("/acomodacoes/villa-enseada");
  });
});
