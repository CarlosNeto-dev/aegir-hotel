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

/*
 * Relógio falso no arquivo todo: a cortina e o pageReady deixam redes de
 * segurança (setTimeout de até 10 s). Com o relógio de verdade, elas
 * disparavam depois do fim do teste, com o jsdom já desmontado ("window is
 * not defined"). No fim de cada teste, elas correm até acabar.
 */
beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState(null, "", "/");
});

afterEach(async () => {
  if (vi.isFakeTimers()) await vi.runAllTimersAsync();
  vi.useRealTimers();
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
    await vi.advanceTimersByTimeAsync(0);
    expect(released).toBe(true);
  });

  it("o mesmo pedido de novo, com a cortina no ar, não troca de página duas vezes", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const again = vi.fn();

    goToPage("/minhas-reservas", "Minhas reservas", vi.fn(), () => Promise.resolve());
    expect(goToPage("/minhas-reservas", "Minhas reservas", again, () => Promise.resolve())).toBe(true);
    expect(curtain).toHaveBeenCalledTimes(1);

    const [, jump, done] = curtain.mock.calls[0] as [string, () => void, () => void];
    jump();
    done();
    await vi.advanceTimersByTimeAsync(0);

    expect(curtain).toHaveBeenCalledTimes(1);
    expect(again).not.toHaveBeenCalled();
  });

  it("outro pedido com a cortina no ar não se perde: segue quando ela termina", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const second = vi.fn();

    goToPage("/acomodacoes", "Acomodações", vi.fn(), () => Promise.resolve());
    expect(goToPage("/minhas-reservas", "Minhas reservas", second, () => Promise.resolve())).toBe(true);
    expect(curtain).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    const [, jump, done] = curtain.mock.calls[0] as [string, () => void, () => void];
    jump();
    done();
    await vi.advanceTimersByTimeAsync(0);

    expect(curtain).toHaveBeenCalledTimes(2);
    expect(curtain.mock.calls[1][0]).toBe("Minhas reservas");
    (curtain.mock.calls[1][1] as () => void)();
    expect(second).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("o pedido guardado segue sem cortina quando ela saiu nesse meio-tempo", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    const unmount = setCurtain(curtain);
    const second = vi.fn();

    goToPage("/acomodacoes", "Acomodações", vi.fn(), () => Promise.resolve());
    goToPage("/", "O hotel", second, () => Promise.resolve());
    window.history.replaceState(null, "", "/acomodacoes");

    const [, jump, done] = curtain.mock.calls[0] as [string, () => void, () => void];
    jump();
    unmount();
    done();
    await vi.advanceTimersByTimeAsync(0);

    expect(second).toHaveBeenCalledWith("/");
  });

  it("só o último pedido guardado vale", async () => {
    fakeWindow();
    const { goToPage, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const older = vi.fn();
    const newer = vi.fn();

    goToPage("/acomodacoes", "Acomodações", vi.fn(), () => Promise.resolve());
    goToPage("/pix", "Pagamento", older, () => Promise.resolve());
    goToPage("/minhas-reservas", "Minhas reservas", newer, () => Promise.resolve());

    const [, jump, done] = curtain.mock.calls[0] as [string, () => void, () => void];
    jump();
    done();
    await vi.advanceTimersByTimeAsync(0);
    (curtain.mock.calls[1][1] as () => void)();

    expect(curtain).toHaveBeenCalledTimes(2);
    expect(older).not.toHaveBeenCalled();
    expect(newer).toHaveBeenCalledWith("/minhas-reservas");
  });
});

describe("holdScroll", () => {
  it("conta quem segura: a página só solta quando o último diálogo fecha", async () => {
    const { holdScroll, isHeld, setLenis } = await freshModule();
    const lenis = { stop: vi.fn(), start: vi.fn() };
    setLenis(lenis as unknown as Parameters<typeof setLenis>[0]);

    holdScroll(true);
    holdScroll(true);
    holdScroll(false);

    expect(isHeld()).toBe(true);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(lenis.start).not.toHaveBeenCalled();

    holdScroll(false);

    expect(isHeld()).toBe(false);
    expect(document.documentElement.style.overflow).toBe("");
    expect(lenis.start).toHaveBeenCalledTimes(1);
  });

  it("um soltar a mais não deixa a conta negativa", async () => {
    const { holdScroll, isHeld } = await freshModule();

    holdScroll(false);
    holdScroll(true);

    expect(isHeld()).toBe(true);
    holdScroll(false);
    expect(isHeld()).toBe(false);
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
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(false);

    main.setAttribute("data-catalog", "ready");
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(true);
    main.remove();
  });
});

describe("pageReady", () => {
  it("espera a página pedida estar no endereço e com o catálogo pronto", async () => {
    fakeWindow();
    const { pageReady } = await freshModule();
    window.history.replaceState(null, "", "/acomodacoes");
    const main = document.createElement("main");
    main.setAttribute("data-catalog", "ready");
    document.body.append(main);

    let ready = false;
    void pageReady("/acomodacoes/villa-enseada").then(() => (ready = true));
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(false);

    window.history.replaceState(null, "", "/acomodacoes/villa-enseada");
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(true);
    main.remove();
  });

  it("uma página sem catálogo está pronta quando o <main> dela chega", async () => {
    fakeWindow();
    const { pageReady } = await freshModule();
    let ready = false;
    void pageReady("/dados-da-conta").then(() => (ready = true));

    window.history.replaceState(null, "", "/dados-da-conta");
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(false);

    const main = document.createElement("main");
    document.body.append(main);
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(true);
    main.remove();
  });

  it("um catálogo ainda carregando segura a cortina, mesmo com o <main> no lugar", async () => {
    fakeWindow();
    const { pageReady } = await freshModule();
    window.history.replaceState(null, "", "/minhas-reservas");
    const main = document.createElement("main");
    main.setAttribute("data-catalog", "loading");
    document.body.append(main);

    let ready = false;
    void pageReady("/minhas-reservas").then(() => (ready = true));
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(false);

    main.setAttribute("data-catalog", "ready");
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(true);
    main.remove();
  });

  it("segue um redirecionamento: a página pedida trocou de endereço sozinha (na TV, /acomodacoes vira a landing)", async () => {
    fakeWindow();
    const { pageReady } = await freshModule();
    window.history.replaceState(null, "", "/minhas-reservas");
    let ready = false;
    void pageReady("/acomodacoes").then(() => (ready = true));

    window.history.replaceState(null, "", "/");
    const main = document.createElement("main");
    main.setAttribute("data-catalog", "loading");
    document.body.append(main);
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(false);

    main.setAttribute("data-catalog", "ready");
    await vi.advanceTimersByTimeAsync(150);
    expect(ready).toBe(true);
    main.remove();
  });

  it("desiste no prazo da cortina: não fica olhando para sempre", async () => {
    fakeWindow();
    const { pageReady } = await freshModule();
    let ready = false;
    void pageReady("/nunca").then(() => (ready = true));

    await vi.advanceTimersByTimeAsync(8100);
    expect(ready).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("followWithCurtain", () => {
  function click(overrides: Partial<{ button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }> = {}) {
    return { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault: vi.fn(), ...overrides };
  }

  it("um clique comum troca de página atrás da cortina, com o nome do destino", async () => {
    fakeWindow();
    const { followWithCurtain, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const push = vi.fn();
    const event = click();

    followWithCurtain(event, "/acomodacoes#villa-enseada", "Acomodações", push);

    expect(event.preventDefault).toHaveBeenCalled();
    const [label, jump] = curtain.mock.calls[0] as [string, () => void];
    expect(label).toBe("Acomodações");
    jump();
    expect(push).toHaveBeenCalledWith("/acomodacoes#villa-enseada");
  });

  it("com Ctrl, ⌘, Shift, Alt ou outro botão, o link abre como sempre (outra aba, outra janela)", async () => {
    fakeWindow();
    const { followWithCurtain, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);

    for (const modifier of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      const event = click(modifier);
      followWithCurtain(event, "/acomodacoes/villa-enseada", "Villa Enseada", vi.fn());
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
    expect(curtain).not.toHaveBeenCalled();
  });

  it("na mesma página (só o #hash muda), não há cortina: o link faz o que sempre fez", async () => {
    fakeWindow();
    const { followWithCurtain, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    window.history.replaceState(null, "", "/acomodacoes");
    const event = click();

    followWithCurtain(event, "/acomodacoes#villa-enseada", "Acomodações", vi.fn());

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(curtain).not.toHaveBeenCalled();
  });

  it("para a landing, a cortina faz as vezes da tela de carregamento", async () => {
    fakeWindow();
    const { followWithCurtain, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    window.history.replaceState(null, "", "/minhas-reservas");
    delete document.documentElement.dataset.siteLoader;
    const push = vi.fn();
    const event = click();

    followWithCurtain(event, "/", "O hotel", push);
    const [, jump] = curtain.mock.calls[0] as [string, () => void];
    jump();

    expect(event.preventDefault).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/");
    expect(document.documentElement.dataset.siteLoader).toBe("done");
    delete document.documentElement.dataset.siteLoader;
  });
});

describe("a prévia da TV (#tv) na troca de página", () => {
  function click() {
    return { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault: vi.fn() };
  }

  afterEach(() => {
    window.history.replaceState(null, "", "/");
    delete document.documentElement.dataset.siteLoader;
  });

  it("a ida à landing atrás da cortina leva o #tv junto", async () => {
    fakeWindow();
    const { curtainTo, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    window.history.replaceState(null, "", "/minhas-reservas#tv");
    const navigate = vi.fn();

    curtainTo("/", "O hotel", navigate);
    const [, jump] = curtain.mock.calls[0] as [string, () => void];
    jump();

    expect(navigate).toHaveBeenCalledWith("/#tv");
  });

  it("um link para outra página leva o #tv junto", async () => {
    fakeWindow();
    const { followWithCurtain, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    window.history.replaceState(null, "", "/minhas-reservas#tv");
    const push = vi.fn();

    followWithCurtain(click(), "/dados-da-conta", "Dados da conta", push);
    const [, jump] = curtain.mock.calls[0] as [string, () => void];
    jump();

    expect(push).toHaveBeenCalledWith("/dados-da-conta#tv");
  });

  it("com menos movimento (sem cortina), o link também leva o #tv junto", async () => {
    fakeWindow(true);
    const { followWithCurtain, setCurtain } = await freshModule();
    setCurtain(vi.fn());
    window.history.replaceState(null, "", "/minhas-reservas#tv");
    const push = vi.fn();
    const event = click();

    followWithCurtain(event, "/dados-da-conta", "Dados da conta", push);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/dados-da-conta#tv");
  });

  it("sem a prévia, o link segue com o endereço de sempre", async () => {
    fakeWindow(true);
    const { followWithCurtain, setCurtain } = await freshModule();
    setCurtain(vi.fn());
    window.history.replaceState(null, "", "/minhas-reservas");
    const push = vi.fn();
    const event = click();

    followWithCurtain(event, "/dados-da-conta", "Dados da conta", push);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});

describe("curtainTo", () => {
  it("uma ida a / (com ou sem #seção) é a da landing: marca a tela de carregamento como feita", async () => {
    fakeWindow();
    const { curtainTo, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    delete document.documentElement.dataset.siteLoader;
    const navigate = vi.fn();

    expect(curtainTo("/#ilha", "A ilha", navigate)).toBe(true);
    const [label, jump] = curtain.mock.calls[0] as [string, () => void];
    jump();

    expect(label).toBe("A ilha");
    expect(navigate).toHaveBeenCalledWith("/#ilha");
    expect(document.documentElement.dataset.siteLoader).toBe("done");
    delete document.documentElement.dataset.siteLoader;
  });

  it("uma ida a outra página segura a cortina até a página nova estar pronta", async () => {
    fakeWindow();
    const { curtainTo, setCurtain } = await freshModule();
    const curtain = vi.fn();
    setCurtain(curtain);
    const navigate = vi.fn((href: string) => window.history.replaceState(null, "", href));

    expect(curtainTo("/minhas-reservas", "Minhas reservas", navigate)).toBe(true);
    const [label, jump, , hold] = curtain.mock.calls[0] as [string, () => void, () => void, Promise<void>];
    expect(label).toBe("Minhas reservas");

    let released = false;
    void hold.then(() => (released = true));
    jump();
    await vi.advanceTimersByTimeAsync(150);
    expect(released).toBe(false);

    const main = document.createElement("main");
    document.body.append(main);
    await vi.advanceTimersByTimeAsync(150);
    expect(released).toBe(true);
    main.remove();
  });

  it("sem cortina montada, devolve false sem perguntar pelo movimento (o link segue sozinho)", async () => {
    vi.stubGlobal("matchMedia", undefined);
    const { curtainTo } = await freshModule();
    expect(curtainTo("/minhas-reservas", "Minhas reservas", vi.fn())).toBe(false);
    vi.unstubAllGlobals();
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
