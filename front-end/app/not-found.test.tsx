// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/app/_shared/lib/section-nav", () => ({ followWithCurtain: vi.fn() }));

import NotFound, { metadata } from "./not-found";

afterEach(cleanup);

describe("NotFound", () => {
  it("diz que a página não existe e leva de volta ao início", () => {
    render(<NotFound />);

    screen.getByRole("heading", { level: 1, name: "Página não encontrada" });
    expect(screen.getByRole("link", { name: "Voltar ao início" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("main").id).toBe("conteudo");
  });

  it("fica fora da busca", () => {
    expect(metadata.robots).toEqual({ index: false });
  });
});
