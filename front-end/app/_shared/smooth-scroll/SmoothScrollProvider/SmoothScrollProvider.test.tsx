// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { instances } = vi.hoisted(() => ({
  instances: [] as { destroy: ReturnType<typeof vi.fn> }[],
}));

/* Uma Lenis de mentira: só conta quem nasceu e quem foi desmontada. */
vi.mock("lenis", () => ({
  default: class {
    destroy = vi.fn();
    on = vi.fn();
    raf = vi.fn();
    start = vi.fn();
    stop = vi.fn();
    resize = vi.fn();
    constructor() {
      instances.push(this);
    }
  },
}));
vi.mock("@/app/_shared/lib/gsap", () => ({
  gsap: { ticker: { add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() } },
  ScrollTrigger: { update: vi.fn(), refresh: vi.fn() },
}));
vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({ usePanels: () => ({ layer: null }) }));
vi.mock("@/app/_shared/panels/settings-panel/SettingsProvider/useSettings", () => ({
  useSettings: () => ({
    ready: true,
    settings: { smoothScroll: true, textSize: "m", font: "a", letters: true, photoShape: "square", footer: "simple" },
  }),
}));
vi.mock("@/app/_shared/smooth-scroll/keyboard-scroll", () => ({ startKeyboardScroll: () => () => undefined }));

import SmoothScrollProvider from "./SmoothScrollProvider";

/* O "reduzir movimento" do sistema, que o teste liga no meio, como o navegador avisa. */
function fakeMotionSetting(reduce: boolean) {
  let matches = reduce;
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }));
  return {
    change(next: boolean) {
      matches = next;
      act(() => listeners.forEach((listener) => listener()));
    },
  };
}

afterEach(() => {
  cleanup();
  instances.length = 0;
});

describe("SmoothScrollProvider", () => {
  it("ligar o reduzir movimento com a página aberta desliga a Lenis na hora", () => {
    const motion = fakeMotionSetting(false);
    render(
      <SmoothScrollProvider>
        <p>página</p>
      </SmoothScrollProvider>,
    );
    expect(instances).toHaveLength(1);

    motion.change(true);

    expect(instances[0].destroy).toHaveBeenCalledTimes(1);
    expect(instances).toHaveLength(1);
  });

  it("desligar o reduzir movimento traz a Lenis de volta", () => {
    const motion = fakeMotionSetting(true);
    render(
      <SmoothScrollProvider>
        <p>página</p>
      </SmoothScrollProvider>,
    );
    expect(instances).toHaveLength(0);

    motion.change(false);

    expect(instances).toHaveLength(1);
  });
});
