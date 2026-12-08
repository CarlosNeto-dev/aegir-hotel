// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";

vi.mock("@/app/_shared/panels/settings-panel/SettingsProvider/useSettings", () => ({
  useSettings: () => ({ settings: DEFAULT_SETTINGS, update: () => {} }),
}));

import GraphicsSection from "./GraphicsSection";

afterEach(cleanup);

/* Os três blocos que a seção pode ter, pelo nome que a pessoa vê. */
function shown() {
  return {
    smoothScroll: screen.queryByText("Rolagem suave") !== null,
    photoShape: screen.queryByText("Formato das fotos") !== null,
    footer: screen.queryByText("Rodapé") !== null,
  };
}

describe("GraphicsSection", () => {
  it("mostra só as partes que a página pede", () => {
    render(<GraphicsSection pointer="mouse" showVideos={false} parts={["photoShape"]} />);

    expect(shown()).toEqual({ smoothScroll: false, photoShape: true, footer: false });
  });

  it("mostra tudo na página inicial", () => {
    render(<GraphicsSection pointer="mouse" showVideos={false} parts={["smoothScroll", "photoShape", "footer"]} />);

    expect(shown()).toEqual({ smoothScroll: true, photoShape: true, footer: true });
  });

  it("a rolagem suave é da roda do mouse: no toque ela some mesmo quando a página a pede", () => {
    render(<GraphicsSection pointer="touch" showVideos={false} parts={["smoothScroll", "photoShape"]} />);

    expect(shown().smoothScroll).toBe(false);
  });
});
