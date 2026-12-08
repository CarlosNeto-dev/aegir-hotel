// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withDetails } from "@/app/_shared/lib/data/suite-details";

const { router, follow } = vi.hoisted(() => ({
  router: { push: () => {} },
  follow: { calls: [] as unknown[][] },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/app/_shared/lib/section-nav", () => ({
  followWithCurtain: (...args: unknown[]) => follow.calls.push(args),
}));

import SuiteText from "./SuiteText";

const VILLA = withDetails({
  id: "villa-enseada",
  code: "villa-enseada",
  name: "Villa Enseada",
  description: "",
  capacity: 2,
  nightlyRate: 1000,
  photoUrl: "/photos/villa-enseada.webp",
  amenities: [],
});

afterEach(() => {
  cleanup();
  follow.calls = [];
});

describe("SuiteText", () => {
  it("Ver a suíte troca de página atrás da cortina, com o nome da suíte", () => {
    render(<SuiteText view={VILLA} on />);

    fireEvent.click(screen.getByRole("link", { name: "Ver a suíte" }));

    expect(follow.calls).toHaveLength(1);
    const [, href, label, push] = follow.calls[0];
    expect([href, label, push]).toEqual(["/acomodacoes/villa-enseada", "Villa Enseada", router.push]);
  });
});
