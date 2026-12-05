// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./gsap", () => ({
  ScrollTrigger: { update: vi.fn(), getAll: () => [] },
}));

type SectionNav = typeof import("./section-nav");

const NEAR_Y = 100;
const FAR_Y = 5000;

/*
 * O módulo guarda as âncoras, a cortina e o "moving" em variáveis próprias,
 * então cada teste importa uma cópia nova (vi.resetModules).
 */
async function freshModule(): Promise<SectionNav> {
  vi.resetModules();
  return import("./section-nav");
}

/*
 * Simula a preferência "reduzir movimento" do sistema e troca o scrollTo
 * do jsdom (que não rola de verdade) por um espião.
 */
function fakeWindow(reduceMotion = false) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduceMotion && query === "(prefers-reduced-motion: reduce)",
    media: query,
  }));
  const scrollTo = vi.fn();
  vi.stubGlobal("scrollTo", scrollTo);
  return { scrollTo };
}

let stopListening = (): void => undefined;

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  stopListening();
  stopListening = () => undefined;
  window.history.replaceState(null, "", "/");
});

/*
 * Ouve um evento da janela até o fim do teste, mesmo se um expect falhar
 * no meio (quem desliga é o afterEach).
 */
function listen(type: string) {
  const handler = vi.fn();
  window.addEventListener(type, handler);
  stopListening = () => window.removeEventListener(type, handler);
  return handler;
}

describe("âncoras", () => {
  it("devolvem a posição registrada e saem ao desfazer", async () => {
    const { anchorTop, setAnchor } = await freshModule();
    const undo = setAnchor("suites", () => 420);

    expect(anchorTop("suites")).toBe(420);

    undo();
    expect(anchorTop("suites")).toBeNull();
  });

  it("não apagam uma âncora mais nova com o mesmo id", async () => {
    const { anchorTop, setAnchor } = await freshModule();
    const undoOld = setAnchor("suites", () => 1);
    setAnchor("suites", () => 2);

    undoOld();

    expect(anchorTop("suites")).toBe(2);
  });
});

describe("setHash", () => {
  it("escreve o hash sem criar histórico", async () => {
    const { setHash } = await freshModule();
    const before = window.history.length;

    setHash("suites");

    expect(window.location.hash).toBe("#suites");
    expect(window.history.length).toBe(before);
  });

  it("não mexe no hash quando ele está travado", async () => {
    const { lockHash, setHash } = await freshModule();
    lockHash(true);

    setHash("suites");

    expect(window.location.hash).toBe("");
  });

});

describe("goToSection", () => {
  it("devolve false para uma seção que não existe", async () => {
    fakeWindow();
    const { goToSection } = await freshModule();

    expect(goToSection("nada", "Nada")).toBe(false);
  });

  it("rola suave até uma seção perto", async () => {
    const { scrollTo } = fakeWindow();
    const { goToSection, setAnchor } = await freshModule();
    setAnchor("suites", () => NEAR_Y);

    expect(goToSection("suites", "Suítes")).toBe(true);
    expect(scrollTo).toHaveBeenCalledWith({ top: NEAR_Y, behavior: "smooth" });
    expect(window.location.hash).toBe("#suites");
  });

  it("usa a cortina para uma seção longe, uma vez por vez", async () => {
    fakeWindow();
    const { goToSection, setAnchor, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    setAnchor("reserva", () => FAR_Y);

    goToSection("reserva", "Reserva");
    goToSection("reserva", "Reserva");
    expect(curtain).toHaveBeenCalledTimes(1);

    const done = curtain.mock.calls[0][2] as () => void;
    done();
    goToSection("reserva", "Reserva");
    expect(curtain).toHaveBeenCalledTimes(2);
  });

  it("pula direto, sem cortina, quando o movimento está reduzido", async () => {
    const { scrollTo } = fakeWindow(true);
    const nav = await freshModule();
    const { goToSection, setAnchor, setCurtain } = nav;
    const { ScrollTrigger } = await import("./gsap");
    const curtain = vi.fn();
    const jumped = listen(nav.JUMP_EVENT);
    setCurtain(curtain);
    setAnchor("reserva", () => FAR_Y);

    goToSection("reserva", "Reserva");

    expect(curtain).not.toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith({ top: FAR_Y, behavior: "instant" });
    expect(ScrollTrigger.update).toHaveBeenCalled();
    expect(jumped).toHaveBeenCalledTimes(1);
  });
});

describe("goToPage", () => {
  it("sem cortina no ar, devolve false e deixa o link seguir sozinho", async () => {
    fakeWindow();
    const { goToPage } = await freshModule();
    const navigate = vi.fn();

    expect(goToPage("/", "O hotel", navigate, () => Promise.resolve())).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("com movimento reduzido, devolve false: a troca é seca, como um link comum", async () => {
    fakeWindow(true);
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);

    expect(goToPage("/", "O hotel", vi.fn(), () => Promise.resolve())).toBe(false);
    expect(curtain).not.toHaveBeenCalled();
  });

  it("navega com a tela coberta e só solta a cortina quando a página nova está pronta", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const navigate = vi.fn();
    let pageReady = (): void => undefined;
    const whenReady = () => new Promise<void>((resolve) => (pageReady = resolve));

    expect(goToPage("/", "O hotel", navigate, whenReady)).toBe(true);

    const [label, jump, , hold] = curtain.mock.calls[0] as [string, () => void, () => void, Promise<void>];
    expect(label).toBe("O hotel");
    expect(navigate).not.toHaveBeenCalled();

    jump();
    jump();
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith("/");

    let released = false;
    void hold.then(() => (released = true));
    await Promise.resolve();
    expect(released).toBe(false);

    pageReady();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(released).toBe(true);
  });

  it("ignora um segundo pedido enquanto a cortina está no ar", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);

    goToPage("/", "O hotel", vi.fn(), () => Promise.resolve());
    expect(goToPage("/", "O hotel", vi.fn(), () => Promise.resolve())).toBe(true);
    expect(curtain).toHaveBeenCalledTimes(1);
  });
});

describe("landingReady", () => {
  it("espera a landing estar no endereço e com o catálogo pronto", async () => {
    fakeWindow();
    const { landingReady } = await freshModule();
    window.history.replaceState(null, "", "/minhas-reservas");

    let ready = false;
    void landingReady().then(() => (ready = true));

    window.history.replaceState(null, "", "/");
    const main = document.createElement("main");
    main.setAttribute("data-catalog", "loading");
    document.body.append(main);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(ready).toBe(false);

    main.setAttribute("data-catalog", "ready");
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(ready).toBe(true);
    main.remove();
  });
});

describe("goToLanding", () => {
  it("a cortina faz as vezes da tela de carregamento: ela é marcada como feita antes da troca", async () => {
    fakeWindow();
    const { goToLanding, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    delete document.documentElement.dataset.siteLoader;
    let loaderAtPush: string | undefined;
    const push = vi.fn(() => (loaderAtPush = document.documentElement.dataset.siteLoader));

    expect(goToLanding("O hotel", push)).toBe(true);
    const [label, jump] = curtain.mock.calls[0] as [string, () => void];
    jump();

    expect(label).toBe("O hotel");
    expect(push).toHaveBeenCalledWith("/");
    expect(loaderAtPush).toBe("done");
    delete document.documentElement.dataset.siteLoader;
  });
});
