// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePillIndicator } from "./usePillIndicator";

const disconnect = vi.fn();

function List({ active }: { active: string | null }) {
  const rootRef = useRef<HTMLDivElement>(null);
  usePillIndicator(rootRef, '[aria-current="page"]', active);

  return (
    <div ref={rootRef} data-testid="root">
      {["a", "b"].map((id) => (
        <a key={id} href={`/${id}`} aria-current={id === active ? "page" : undefined}>
          {id}
        </a>
      ))}
    </div>
  );
}

beforeEach(() => {
  disconnect.mockReset();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect = disconnect;
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("usePillIndicator", () => {
  it("com um link ativo, a pílula aparece e recebe posição e largura", () => {
    const { getByTestId } = render(<List active="a" />);
    const root = getByTestId("root");

    expect(root.style.getPropertyValue("--ind-o")).toBe("1");
    expect(root.style.getPropertyValue("--ind-x")).toBe("0px");
    expect(root.style.getPropertyValue("--ind-w")).toBe("0px");
  });

  it("sem link ativo, a pílula some", () => {
    const { getByTestId } = render(<List active={null} />);
    expect(getByTestId("root").style.getPropertyValue("--ind-o")).toBe("0");
  });

  it("quando a chave muda, mede de novo", () => {
    const { getByTestId, rerender } = render(<List active={null} />);
    rerender(<List active="b" />);
    expect(getByTestId("root").style.getPropertyValue("--ind-o")).toBe("1");
  });

  /*
   * Na primeira medida a pílula viria deslizando do x=0 até o link a cada
   * página nova. Ela tem de nascer no lugar: o sinal que liga a transição só
   * aparece depois que uma posição real (link com largura) foi escrita.
   */
  describe("primeira medida", () => {
    let widthSpy: ReturnType<typeof vi.spyOn>;
    let width = 0;

    beforeEach(() => {
      width = 0;
      widthSpy = vi
        .spyOn(HTMLElement.prototype, "offsetWidth", "get")
        .mockImplementation(() => width);
    });

    afterEach(() => widthSpy.mockRestore());

    it("sem link ativo, a transição fica desligada", () => {
      const { getByTestId } = render(<List active={null} />);
      expect(getByTestId("root").dataset.pillReady).toBeUndefined();
    });

    it("com o link ainda sem largura (escondido), a transição fica desligada", () => {
      const { getByTestId } = render(<List active="a" />);
      expect(getByTestId("root").dataset.pillReady).toBeUndefined();
    });

    it("depois de pôr a pílula no lugar, liga a transição e a mantém ligada", () => {
      width = 80;
      const { getByTestId, rerender } = render(<List active={null} />);
      const root = getByTestId("root");
      expect(root.dataset.pillReady).toBeUndefined();

      rerender(<List active="a" />);
      expect(root.style.getPropertyValue("--ind-w")).toBe("80px");
      expect(root.dataset.pillReady).toBe("true");

      rerender(<List active="b" />);
      expect(root.dataset.pillReady).toBe("true");
    });
  });

  it("ao sair da tela, para de observar o tamanho", () => {
    const { unmount } = render(<List active="a" />);
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
