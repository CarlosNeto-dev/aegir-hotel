// @vitest-environment jsdom
import type Lenis from "lenis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * O relógio do GSAP é falso: o teste guarda a função de cada quadro e a roda
 * na mão, com o tempo que quiser.
 */
const { ticker } = vi.hoisted(() => ({
  ticker: { add: vi.fn(), remove: vi.fn() },
}));

vi.mock("@/app/_shared/lib/gsap", () => ({ gsap: { ticker } }));

import { startKeyboardScroll } from "./keyboard-scroll";

type Step = (time: number, deltaMs: number) => void;

let lenis: { scroll: number; scrollTo: ReturnType<typeof vi.fn> };
let blocked = false;
let stop: () => void = () => undefined;

/* A função de quadro que a rolagem pôs no ticker (a última). */
function step(): Step {
  const call = ticker.add.mock.calls.at(-1);
  if (!call) throw new Error("A rolagem não pôs nada no ticker.");
  return call[0] as Step;
}

/* Roda `count` quadros de 16 ms e devolve a última posição pedida à Lenis. */
function frames(count: number): number {
  const run = step();
  for (let i = 0; i < count; i += 1) run(0, 16);
  return lastPosition();
}

function lastPosition(): number {
  return lenis.scrollTo.mock.calls.at(-1)?.[0] ?? 0;
}

function press(key: string, init: KeyboardEventInit = {}, target: EventTarget = window): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

function lift(key: string) {
  window.dispatchEvent(new KeyboardEvent("keyup", { key }));
}

/* Depois de soltar: anda até o ticker tirar a função de quadro (ou desistir). */
function untilStopped(): boolean {
  const run = step();
  for (let i = 0; i < 200; i += 1) {
    run(0, 16);
    if (ticker.remove.mock.calls.some(([fn]) => fn === run)) return true;
  }
  return false;
}

beforeEach(() => {
  ticker.add.mockReset();
  ticker.remove.mockReset();
  blocked = false;
  lenis = { scroll: 0, scrollTo: vi.fn() };
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 10_000 });
  stop = startKeyboardScroll(
    () => lenis as unknown as Lenis,
    () => blocked,
  );
});

afterEach(() => {
  stop();
  document.body.innerHTML = "";
});

describe("startKeyboardScroll", () => {
  it("a seta para baixo começa a rolar pela Lenis e segura a tecla", () => {
    const event = press("ArrowDown");

    expect(event.defaultPrevented).toBe(true);
    expect(ticker.add).toHaveBeenCalledTimes(1);
    expect(frames(10)).toBeGreaterThan(0);
  });

  it("digitando num campo, a seta é do campo", () => {
    const input = document.createElement("input");
    document.body.append(input);
    const event = press("ArrowDown", {}, input);

    expect(event.defaultPrevented).toBe(false);
    expect(ticker.add).not.toHaveBeenCalled();
  });

  it.each(["altKey", "ctrlKey", "metaKey"] as const)("com %s, a seta segue o navegador", (modifier) => {
    const event = press("ArrowDown", { [modifier]: true });

    expect(event.defaultPrevented).toBe(false);
    expect(ticker.add).not.toHaveBeenCalled();
  });

  it("com blocked() verdadeiro (uma cena ou painel com as setas), não faz nada", () => {
    blocked = true;
    const event = press("ArrowDown");

    expect(event.defaultPrevented).toBe(false);
    expect(ticker.add).not.toHaveBeenCalled();
  });

  it("a repetição da tecla presa não recomeça a rolagem, mas ainda segura o passo do navegador", () => {
    press("ArrowDown");
    const before = frames(20);

    const repeat = press("ArrowDown", { repeat: true });
    expect(repeat.defaultPrevented).toBe(true);
    expect(ticker.add).toHaveBeenCalledTimes(1);
    expect(frames(1)).toBeGreaterThan(before);
  });

  it("soltar a seta desacelera até parar e tira o quadro do ticker", () => {
    press("ArrowDown");
    frames(10);
    lift("ArrowDown");

    expect(untilStopped()).toBe(true);
  });

  it("soltar a outra seta não para a que está apertada", () => {
    press("ArrowDown");
    frames(5);
    lift("ArrowUp");

    expect(untilStopped()).toBe(false);
  });

  it("a janela perder o foco solta a seta (o keyup nunca chegaria)", () => {
    press("ArrowDown");
    frames(10);
    window.dispatchEvent(new Event("blur"));

    expect(untilStopped()).toBe(true);
  });

  it("depois de desligar, as setas não fazem mais nada", () => {
    stop();
    const event = press("ArrowDown");

    expect(event.defaultPrevented).toBe(false);
    expect(ticker.add).not.toHaveBeenCalled();
  });
});
