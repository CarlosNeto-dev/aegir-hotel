// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ShapePicker from "./ShapePicker";

const OPTIONS = [
  { id: "dot", label: "Bolinha" },
  { id: "ring", label: "Anel" },
] as const;

/* O vídeo só observa se está na tela: aqui ele nunca entra. */
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ShapePicker", () => {
  it("o nome de cada opção é só o rótulo, mesmo com o botão do vídeo dentro", () => {
    render(
      <ShapePicker
        name="cursor"
        legend="Cursor"
        group="cursor"
        options={OPTIONS}
        value="dot"
        onChange={() => {}}
        showVideos
      />,
    );

    expect(screen.getByRole("radio", { name: "Bolinha" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Anel" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Tocar a demonstração" })).toHaveLength(2);
  });
});
