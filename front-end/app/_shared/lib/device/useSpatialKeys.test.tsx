// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useSpatialKeys } from "./useSpatialKeys";

/* O jsdom não mede nada: cada botão recebe a caixa dele à mão. */
function button(name: string, left: number, top: number, attributes: Record<string, string> = {}): HTMLButtonElement {
  const element = document.createElement("button");
  element.textContent = name;
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  element.getBoundingClientRect = () =>
    ({ left, top, right: left + 200, bottom: top + 40, width: 200, height: 40 }) as DOMRect;
  document.body.append(element);
  return element;
}

function press(key: string): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  window.dispatchEvent(event);
  return event;
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("useSpatialKeys", () => {
  it("▼ ▲ ▶ ◀ levam o foco ao controle mais perto naquela direção", () => {
    const suite = button("Suíte", 0, 0, { "data-tv-start": "" });
    const checkIn = button("Chegada", 0, 60);
    const drawer = button("A suíte", 900, 0);
    renderHook(() => useSpatialKeys(true));

    suite.focus();
    expect(press("ArrowDown").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(checkIn);

    press("ArrowUp");
    press("ArrowRight");
    expect(document.activeElement).toBe(drawer);

    press("ArrowLeft");
    expect(document.activeElement).toBe(suite);
  });

  it("sem foco nenhum, a primeira seta acende a linha da suíte", () => {
    const suite = button("Suíte", 0, 0, { "data-tv-start": "" });
    button("Chegada", 0, 60);
    renderHook(() => useSpatialKeys(true));

    press("ArrowDown");

    expect(document.activeElement).toBe(suite);
  });

  it("não mexe quando o calendário ou a lista já usaram a seta, nem desligado", () => {
    const suite = button("Suíte", 0, 0);
    button("Chegada", 0, 60);
    const { rerender } = renderHook(({ on }) => useSpatialKeys(on), { initialProps: { on: true } });
    suite.focus();

    const used = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    used.preventDefault();
    window.dispatchEvent(used);
    expect(document.activeElement).toBe(suite);

    rerender({ on: false });
    press("ArrowDown");
    expect(document.activeElement).toBe(suite);
  });

  it("chega antes da rolagem pelo teclado, que já escutava a window", () => {
    const seen: boolean[] = [];
    const keyboardScroll = (event: KeyboardEvent): void => {
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    window.addEventListener("keydown", keyboardScroll);
    const suite = button("Suíte", 0, 0, { "data-tv-start": "" });
    const checkIn = button("Chegada", 0, 60);
    renderHook(() => useSpatialKeys(true));

    suite.focus();
    press("ArrowDown");
    window.removeEventListener("keydown", keyboardScroll);

    expect(document.activeElement).toBe(checkIn);
    expect(seen).toEqual([true]);
  });

  it("uma fileira que já usa ◀ ▶ fica com elas, e ▼ entra pela foto acesa", () => {
    const see = button("Ver a suíte", 0, 300);
    const rail = document.createElement("ul");
    rail.setAttribute("data-arrows-x", "");
    document.body.append(rail);
    const first = button("Falésia", 0, 500);
    const lit = button("Enseada", 250, 500, { "aria-current": "true" });
    rail.append(first, lit);
    renderHook(() => useSpatialKeys(true));

    see.focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(lit);

    expect(press("ArrowLeft").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(lit);

    press("ArrowUp");
    expect(document.activeElement).toBe(see);
  });

  it("dentro de um diálogo (o calendário aberto), as setas são dele", () => {
    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    document.body.append(dialog);
    const day = button("9", 0, 0);
    dialog.append(day);
    button("Chegada", 0, 60);
    renderHook(() => useSpatialKeys(true));

    day.focus();
    press("ArrowDown");

    expect(document.activeElement).toBe(day);
  });
});
