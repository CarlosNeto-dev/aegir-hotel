// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useModalFocus } from "./useModalFocus";

/*
 * A página do teste: um botão fora (quem abriu), um aviso que já estava
 * inerte e o diálogo com dois botões e uma aba escondida no meio.
 */
function makePage() {
  document.body.innerHTML = `
    <button id="opener">Abrir</button>
    <aside id="already"></aside>
    <div id="root">
      <div id="panel">
        <button id="close">Fechar</button>
        <div hidden><button id="hidden">Escondido</button></div>
        <button id="last">Próxima</button>
      </div>
    </div>`;
  const get = (id: string) => document.getElementById(id) as HTMLElement;
  get("already").inert = true;
  get("opener").focus();
  return { get, refs: { root: { current: get("root") }, panel: { current: get("panel") }, initial: { current: get("close") } } };
}

function press(key: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true });
  document.activeElement?.dispatchEvent(event);
  return event;
}

describe("useModalFocus", () => {
  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
  });

  it("ao abrir, deixa o resto inerte e leva o foco ao inicial", () => {
    const { get, refs } = makePage();
    renderHook(() => useModalFocus({ open: true, ...refs, onClose: vi.fn() }));

    expect(get("opener").inert).toBe(true);
    expect(get("root").inert).toBeFalsy();
    expect(document.activeElement).toBe(get("close"));
  });

  it("prende o Tab no painel e pula o que está escondido", () => {
    const { get, refs } = makePage();
    renderHook(() => useModalFocus({ open: true, ...refs, onClose: vi.fn() }));

    get("last").focus();
    expect(press("Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get("close"));

    expect(press("Tab", true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get("last"));
  });

  it("o Tab também pula o que está inerte (a aba da reserva escondida)", () => {
    document.body.innerHTML = `
      <div id="root">
        <div id="panel">
          <div inert><button id="dead">Segure para reservar</button></div>
          <button id="close">Fechar</button>
          <button id="last">Próxima</button>
        </div>
      </div>`;
    const get = (id: string) => document.getElementById(id) as HTMLElement;
    const refs = { root: { current: get("root") }, panel: { current: get("panel") }, initial: { current: get("close") } };
    renderHook(() => useModalFocus({ open: true, ...refs, onClose: vi.fn() }));

    expect(press("Tab", true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get("last"));
  });

  it("fecha com Esc", () => {
    const { refs } = makePage();
    const onClose = vi.fn();
    renderHook(() => useModalFocus({ open: true, ...refs, onClose }));

    press("Escape");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("não fecha com um Esc que alguém de dentro já tratou", () => {
    const { get, refs } = makePage();
    const onClose = vi.fn();
    renderHook(() => useModalFocus({ open: true, ...refs, onClose }));

    get("last").addEventListener("keydown", (event) => event.preventDefault());
    get("last").focus();
    press("Escape");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ao fechar, desfaz só o inerte que pôs e devolve o foco a quem abriu", () => {
    const { get, refs } = makePage();
    const onClose = vi.fn();
    const { rerender } = renderHook(({ open }) => useModalFocus({ open, ...refs, onClose }), {
      initialProps: { open: true },
    });

    rerender({ open: false });

    expect(get("opener").inert).toBe(false);
    expect(get("already").inert).toBe(true);
    expect(document.activeElement).toBe(get("opener"));
    press("Escape");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("ao fechar, usa o returnFocus quando ele acha alguém", () => {
    const { get, refs } = makePage();
    const other = document.createElement("button");
    document.body.appendChild(other);
    let target: HTMLElement | null = other;
    const { rerender } = renderHook(
      ({ open }) => useModalFocus({ open, ...refs, onClose: vi.fn(), returnFocus: () => target }),
      { initialProps: { open: true } },
    );

    rerender({ open: false });
    expect(document.activeElement).toBe(other);

    target = null;
    get("opener").focus();
    rerender({ open: true });
    rerender({ open: false });
    expect(document.activeElement).toBe(get("opener"));
  });

  it("fechado, não mexe em nada", () => {
    const { get, refs } = makePage();
    renderHook(() => useModalFocus({ open: false, ...refs, onClose: vi.fn() }));

    expect(get("opener").inert).toBeFalsy();
    expect(document.activeElement).toBe(get("opener"));
  });
});
