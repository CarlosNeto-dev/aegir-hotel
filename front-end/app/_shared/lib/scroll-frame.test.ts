// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

type ScrollFrame = typeof import("./scroll-frame");

let frames: FrameRequestCallback[] = [];

/*
 * O módulo guarda os ouvintes numa variável própria, então cada teste
 * importa uma cópia nova. O requestAnimationFrame falso só guarda o
 * callback, e o teste decide quando o quadro "acontece".
 */
async function freshModule(): Promise<ScrollFrame> {
  vi.resetModules();
  return import("./scroll-frame");
}

/* Faz o quadro "acontecer": roda os callbacks guardados até agora. */
function runFrame(): void {
  const pending = frames;
  frames = [];
  pending.forEach((callback) => callback(0));
}

beforeEach(() => {
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.push(callback);
    return frames.length;
  });
});

describe("clamp, range, ease e lerp", () => {
  it("prendem e interpolam números", async () => {
    const { clamp, ease, lerp, range } = await freshModule();

    expect(clamp(2)).toBe(1);
    expect(clamp(-1)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(range(5, 0, 10)).toBe(0.5);
    expect(range(20, 0, 10)).toBe(1);
    expect(range(-5, 0, 10)).toBe(0);
    expect(ease(0)).toBe(0);
    expect(ease(0.25)).toBe(0.15625);
    expect(ease(0.5)).toBe(0.5);
    expect(ease(1)).toBe(1);
    expect(lerp(0, 10, 0.25)).toBe(2.5);
  });
});

describe("onScrollFrame", () => {
  it("chama o ouvinte logo ao registrar, no próximo quadro", async () => {
    const { onScrollFrame } = await freshModule();
    const listener = vi.fn();

    onScrollFrame(listener);
    runFrame();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("junta vários scrolls do mesmo quadro numa chamada só", async () => {
    const { onScrollFrame } = await freshModule();
    const listener = vi.fn();
    onScrollFrame(listener);
    runFrame();

    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("scroll"));
    window.dispatchEvent(new Event("resize"));
    runFrame();

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("desliga o scroll e o resize quando sai o último ouvinte", async () => {
    const { onScrollFrame } = await freshModule();
    const remove = vi.spyOn(window, "removeEventListener");
    const stopFirst = onScrollFrame(vi.fn());
    const stopSecond = onScrollFrame(vi.fn());

    stopFirst();
    expect(remove).not.toHaveBeenCalled();

    stopSecond();
    const removed = remove.mock.calls.map(([type]) => type);
    expect(removed).toEqual(expect.arrayContaining(["scroll", "resize"]));
  });
});
