// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gsap } from "@/app/_shared/lib/gsap";
import GalleryDetail from "./GalleryDetail";

// A foto em si (otimizador do Next, peso dos Ajustes) não importa aqui.
vi.mock("@/app/(landing)/landing-layout/LandingMain/sections/GallerySection/GalleryPaper/GalleryPaper", () => ({ default: () => null }));

/*
 * O registro do ScrollTrigger pede o matchMedia já na importação. O detalhe
 * só usa o núcleo do GSAP, que é o de verdade aqui.
 */
vi.mock("@/app/_shared/lib/gsap", async () => {
  const { gsap } = await import("gsap");
  return { gsap };
});

function stubMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

function props(index: number | null, onClosed = vi.fn()) {
  return {
    index,
    getSource: () => null,
    onAway: vi.fn(),
    onStep: vi.fn(),
    onClose: vi.fn(),
    onClosed,
  };
}

/* Espera de verdade: o GSAP anda pelo relógio do requestAnimationFrame. */
function wait(ms: number) {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
}

beforeEach(() => stubMotion(false));

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
});

describe("GalleryDetail", () => {
  it("ao fechar, avisa quando a volta acaba", async () => {
    const onClosed = vi.fn();
    const { rerender } = render(<GalleryDetail {...props(0, onClosed)} />);
    rerender(<GalleryDetail {...props(null, onClosed)} />);

    await wait(500);
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  /*
   * Se a página sai no meio da volta, o tween não pode seguir vivo e chamar
   * quem já foi embora (setState e onClosed depois de desmontar).
   */
  it("ao desmontar no meio da volta, mata os tweens e não chama onClosed", async () => {
    const onClosed = vi.fn();
    const { rerender, unmount } = render(<GalleryDetail {...props(0, onClosed)} />);
    rerender(<GalleryDetail {...props(null, onClosed)} />);

    const dialog = document.querySelector('[role="dialog"]');
    const print = dialog?.querySelector("div > div > div > div");
    expect(print).toBeTruthy();
    expect(gsap.getTweensOf(print!)).not.toHaveLength(0);

    unmount();
    expect(gsap.getTweensOf(print!)).toHaveLength(0);

    await wait(500);
    expect(onClosed).not.toHaveBeenCalled();
  });
});
