// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PointerKind } from "./pointer-kind";

type Device = {
  userAgent?: string;
  maxTouchPoints?: number;
  media?: string[];
};

type UsePointerKind = () => PointerKind;

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const LG_TV_UA =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/79.0 Safari/537.36 WebAppManager";

/*
 * Monta um aparelho falso: o user agent, os pontos de toque e as media
 * queries que dão "matches". O unstubGlobals do vitest.config desfaz tudo
 * depois de cada teste.
 */
function fakeDevice({
  userAgent = DESKTOP_UA,
  maxTouchPoints = 0,
  media = [],
}: Device): void {
  vi.stubGlobal("navigator", { userAgent, maxTouchPoints });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: media.includes(query),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

/*
 * Carrega o hook de novo, com a store zerada. A store mora no módulo e vale
 * a visita inteira; sem o resetModules, o tipo de um teste vazaria para o
 * seguinte.
 */
async function loadHook(): Promise<UsePointerKind> {
  vi.resetModules();
  const module = await import("./usePointerKind");

  return module.usePointerKind;
}

/*
 * Dispara um evento de ponteiro na janela. O PointerEvent não existe em
 * todas as versões do jsdom, então o pointerType vai num Event comum.
 */
function firePointer(
  type: "pointerdown" | "pointermove",
  pointerType: string,
): void {
  const event = new Event(type);
  Object.defineProperty(event, "pointerType", { value: pointerType });
  act(() => {
    window.dispatchEvent(event);
  });
}

/*
 * Renderiza o hook e guarda o valor de cada desenho. Com hydrate, o React
 * hidrata como na página de verdade: o primeiro desenho usa o valor do
 * servidor.
 */
function renderKind(usePointerKind: UsePointerKind, hydrate = false) {
  const seen: PointerKind[] = [];
  const hook = renderHook(
    () => {
      const kind = usePointerKind();
      seen.push(kind);
      return kind;
    },
    { hydrate },
  );

  return { ...hook, seen };
}

/* Só as chamadas de ouvinte de ponteiro, entre todas as que o espião viu. */
function pointerCalls(spy: { mock: { calls: unknown[][] } }): unknown[][] {
  return spy.mock.calls.filter((call) =>
    ["pointerdown", "pointermove"].includes(call[0] as string),
  );
}

afterEach(() => {
  cleanup();
});

describe("usePointerKind", () => {
  it('na hidratação começa em "mouse" (como no servidor) e troca pelo palpite, sem erro do React', async () => {
    fakeDevice({ maxTouchPoints: 5, media: ["(pointer: coarse)"] });
    const usePointerKind = await loadHook();
    const consoleError = vi.spyOn(console, "error");

    const { result, seen } = renderKind(usePointerKind, true);

    expect(seen[0]).toBe("mouse");
    expect(result.current).toBe("touch");
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("fora da hidratação já começa no palpite", async () => {
    fakeDevice({ maxTouchPoints: 5, media: ["(pointer: coarse)"] });
    const usePointerKind = await loadHook();

    const { seen } = renderKind(usePointerKind);

    expect(seen[0]).toBe("touch");
  });

  it('dá "remote" para uma TV', async () => {
    fakeDevice({ userAgent: LG_TV_UA });
    const usePointerKind = await loadHook();

    expect(renderKind(usePointerKind).result.current).toBe("remote");
  });

  it('dá "touch" para uma tela sem hover', async () => {
    fakeDevice({ maxTouchPoints: 0, media: ["(hover: none)"] });
    const usePointerKind = await loadHook();

    expect(renderKind(usePointerKind).result.current).toBe("touch");
  });

  it('dá "mouse" para um computador comum', async () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    const usePointerKind = await loadHook();

    expect(renderKind(usePointerKind).result.current).toBe("mouse");
  });

  it("segue o primeiro toque ou mouse de verdade", async () => {
    fakeDevice({ maxTouchPoints: 5, media: ["(pointer: coarse)"] });
    const usePointerKind = await loadHook();
    const { result } = renderKind(usePointerKind);

    firePointer("pointermove", "mouse");
    expect(result.current).toBe("mouse");

    firePointer("pointerdown", "pen");
    expect(result.current).toBe("touch");

    firePointer("pointermove", "desconhecido");
    expect(result.current).toBe("touch");
  });

  it('trava o "remote": mouse e toque não tiram da TV', async () => {
    fakeDevice({ userAgent: LG_TV_UA });
    const usePointerKind = await loadHook();
    const { result } = renderKind(usePointerKind);

    firePointer("pointermove", "mouse");
    firePointer("pointerdown", "touch");

    expect(result.current).toBe("remote");
  });

  it('também trava o "remote" que veio só das setas', async () => {
    fakeDevice({ maxTouchPoints: 0, media: ["(pointer: none)"] });
    const usePointerKind = await loadHook();
    const { result } = renderKind(usePointerKind);

    firePointer("pointermove", "mouse");

    expect(result.current).toBe("remote");
  });

  it("dois leitores concordam e existe um par só de ouvintes", async () => {
    fakeDevice({ maxTouchPoints: 5, media: ["(pointer: coarse)"] });
    const usePointerKind = await loadHook();
    const add = vi.spyOn(window, "addEventListener");

    const first = renderKind(usePointerKind);
    const second = renderKind(usePointerKind);
    firePointer("pointermove", "mouse");

    expect(first.result.current).toBe("mouse");
    expect(second.result.current).toBe("mouse");
    expect(pointerCalls(add)).toHaveLength(2);
  });

  it("desliga os ouvintes só quando sai o último leitor", async () => {
    fakeDevice({});
    const usePointerKind = await loadHook();
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const first = renderKind(usePointerKind);
    const second = renderKind(usePointerKind);

    first.unmount();
    expect(pointerCalls(remove)).toHaveLength(0);

    second.unmount();
    const added = pointerCalls(add);
    expect(added).toHaveLength(2);
    added.forEach(([type, handler]) => {
      expect(remove).toHaveBeenCalledWith(type, handler);
    });
  });

  it('o "remote" vale a visita: sobrevive a uma nova montagem', async () => {
    fakeDevice({ userAgent: LG_TV_UA });
    const usePointerKind = await loadHook();
    renderKind(usePointerKind).unmount();

    fakeDevice({ media: ["(pointer: fine)"] });

    expect(renderKind(usePointerKind).result.current).toBe("remote");
  });

  it("o tipo confirmado por evento sobrevive a uma nova montagem", async () => {
    fakeDevice({ media: ["(pointer: fine)"] });
    const usePointerKind = await loadHook();
    const first = renderKind(usePointerKind);
    firePointer("pointerdown", "touch");
    first.unmount();

    expect(renderKind(usePointerKind).result.current).toBe("touch");
  });
});
