import { describe, expect, it } from "vitest";
import { getRouteSettings, getSectionText } from "./settings-routes";

describe("getRouteSettings", () => {
  it("dá todas as seções na página inicial", () => {
    const route = getRouteSettings("/");

    expect(route.label).toBe("Página inicial");
    expect(route.sections).toContain("presets");
    expect(route.sections).toContain("pointer");
    expect(route.sections).toContain("screen");
  });

  it("dá só o essencial na página inicial da TV", () => {
    expect(getRouteSettings("/", true).sections).toEqual([
      "letters",
      "graphics",
      "accessibility",
      "screen",
    ]);
  });

  it("reconhece as outras rotas pelo começo do endereço", () => {
    expect(getRouteSettings("/pix").label).toBe("Pagamento PIX");
    expect(getRouteSettings("/confirmar-email").label).toBe("Confirmar e-mail");
    expect(getRouteSettings("/redefinir-senha").label).toBe("Redefinir senha");
    expect(getRouteSettings("/acomodacoes").label).toBe("Acomodações");
    expect(getRouteSettings("/minhas-reservas").label).toBe("Minhas reservas");
    expect(getRouteSettings("/dados-da-conta").label).toBe("Dados da conta");
  });

  it("mostra a chave do Modo TV só nas páginas que têm versão de TV: a inicial, a lista, a suíte e Dados da conta", () => {
    expect(getRouteSettings("/").sections).toContain("screen");
    expect(getRouteSettings("/acomodacoes").sections).toContain("screen");
    expect(getRouteSettings("/acomodacoes/villa-enseada").sections).toContain("screen");
    expect(getRouteSettings("/dados-da-conta").sections).toContain("screen");
    expect(getRouteSettings("/pix").sections).not.toContain("screen");
    expect(getRouteSettings("/minhas-reservas").sections).not.toContain("screen");
  });

  it("no site publicado a chave do Modo TV some, também na TV: ela é só para testar", () => {
    expect(getRouteSettings("/", false, false).sections).not.toContain("screen");
    expect(getRouteSettings("/", true, false).sections).toEqual(["letters", "graphics", "accessibility"]);
    expect(getRouteSettings("/acomodacoes", false, false).sections).not.toContain("screen");
    expect(getRouteSettings("/acomodacoes/villa-enseada", false, false).sections).not.toContain("screen");
  });

  it("em redefinir senha (um formulário, sem rolagem nem animação) dá o ponteiro e a acessibilidade, como em minhas reservas", () => {
    expect(getRouteSettings("/redefinir-senha").sections).toEqual(["pointer", "accessibility"]);
    expect(getRouteSettings("/redefinir-senha").graphics).toEqual([]);
  });

  it("no link do PIX (um cartão, sem rolagem nem animação) dá o ponteiro e a acessibilidade", () => {
    expect(getRouteSettings("/pix").sections).toEqual(["pointer", "accessibility"]);
    expect(getRouteSettings("/pix").graphics).toEqual([]);
  });

  it("no link de confirmar o e-mail (o mesmo cartão curto) dá o ponteiro e a acessibilidade", () => {
    expect(getRouteSettings("/confirmar-email").sections).toEqual(["pointer", "accessibility"]);
    expect(getRouteSettings("/confirmar-email").graphics).toEqual([]);
  });

  it("volta à página inicial numa rota desconhecida", () => {
    expect(getRouteSettings("/nao-existe").label).toBe("Página inicial");
  });
});

describe("getSectionText", () => {
  it("troca o nome da seção do ponteiro conforme o aparelho", () => {
    expect(getSectionText("pointer", "mouse").label).toBe("Cursor");
    expect(getSectionText("pointer", "touch").label).toBe("Toque");
    expect(getSectionText("pointer", "remote").label).toBe("Destaque");
  });

  it("usa o texto próprio da TV quando ele existe", () => {
    expect(getSectionText("letters", "remote", true).label).toBe("Fonte");
    expect(getSectionText("letters", "mouse").label).toBe("Letras");
  });
});

describe("páginas da reserva", () => {
  it("dá às páginas da reserva o que muda alguma coisa nelas (no site publicado, sem a chave de teste)", () => {
    expect(getRouteSettings("/acomodacoes", false, false).sections).toEqual(["pointer", "letters", "graphics", "speed", "accessibility"]);
    expect(getRouteSettings("/acomodacoes/villa-enseada", false, false).sections).toEqual(["pointer", "accessibility"]);
    expect(getRouteSettings("/acomodacoes/villa-enseada").label).toBe("Acomodações");
  });
});

describe("o que a seção Gráficos mostra em cada página", () => {
  it("na página inicial, tudo: a rolagem, o formato das fotos e o rodapé", () => {
    expect(getRouteSettings("/").graphics).toEqual(["smoothScroll", "photoShape", "footer"]);
  });

  it("na TV e na lista de acomodações (uma tela só, sem rodapé), só o formato das fotos", () => {
    expect(getRouteSettings("/", true).graphics).toEqual(["photoShape"]);
    expect(getRouteSettings("/acomodacoes").graphics).toEqual(["photoShape"]);
  });

  it("na página de uma suíte (uma tela só, foto sem recorte), nada: a seção some", () => {
    expect(getRouteSettings("/acomodacoes/villa-enseada").graphics).toEqual([]);
  });
});