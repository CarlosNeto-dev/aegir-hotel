// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { inertBehind } from "./loader-inert";

afterEach(() => {
  document.body.innerHTML = "";
});

/* O corpo da landing: o header fora da página, e a tela de carregamento dentro dela, antes do conteúdo. */
function page() {
  document.body.innerHTML = `
    <header id="header"></header>
    <div id="page">
      <div id="loader"><p>Carregando</p></div>
      <main id="main"></main>
    </div>
    <aside id="already" inert></aside>
    <script id="script"></script>
  `;
  return (id: string) => document.getElementById(id) as HTMLElement;
}

describe("inertBehind", () => {
  it("tira do Tab tudo o que está atrás da tela, menos ela e os pais dela", () => {
    const byId = page();

    inertBehind(byId("loader"));

    expect(byId("header").hasAttribute("inert")).toBe(true);
    expect(byId("main").hasAttribute("inert")).toBe(true);
    expect(byId("loader").hasAttribute("inert")).toBe(false);
    expect(byId("page").hasAttribute("inert")).toBe(false);
    expect(byId("script").hasAttribute("inert")).toBe(false);
  });

  it("desfazer devolve só o que ela marcou", () => {
    const byId = page();

    const undo = inertBehind(byId("loader"));
    undo();

    expect(byId("header").hasAttribute("inert")).toBe(false);
    expect(byId("main").hasAttribute("inert")).toBe(false);
    expect(byId("already").hasAttribute("inert")).toBe(true);
  });

  it("desfazer não apaga o inert que outro dono pôs depois dela (a prop inert do React)", () => {
    const byId = page();

    const undo = inertBehind(byId("loader"));
    // Durante a tela, o React passa a querer o main inert e reescreve o atributo.
    byId("main").setAttribute("inert", "");
    undo();

    expect(byId("main").hasAttribute("inert")).toBe(true);
    expect(byId("header").hasAttribute("inert")).toBe(false);
  });

  it("desfazer não devolve o inert que outro dono tirou e pôs de volta", () => {
    const byId = page();

    const undo = inertBehind(byId("loader"));
    byId("header").removeAttribute("inert");
    byId("header").setAttribute("inert", "");
    undo();

    expect(byId("header").hasAttribute("inert")).toBe(true);
  });

  it("desfazer respeita o dono mesmo quando a mudança já foi entregue antes", async () => {
    const byId = page();

    const undo = inertBehind(byId("loader"));
    byId("main").setAttribute("inert", "");
    await Promise.resolve();
    undo();

    expect(byId("main").hasAttribute("inert")).toBe(true);
  });
});
