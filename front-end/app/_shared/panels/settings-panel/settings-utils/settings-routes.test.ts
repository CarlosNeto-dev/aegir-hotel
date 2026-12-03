import { describe, expect, it } from "vitest";
import { getRouteSettings, getSectionText } from "./settings-routes";

describe("getRouteSettings", () => {
  it("dá todas as seções na página inicial", () => {
    const route = getRouteSettings("/");

    expect(route.label).toBe("Página inicial");
    expect(route.sections).toContain("presets");
    expect(route.sections).toContain("pointer");
  });

  it("dá só o essencial na página inicial da TV", () => {
    expect(getRouteSettings("/", true).sections).toEqual([
      "letters",
      "graphics",
      "accessibility",
    ]);
  });

  it("reconhece as outras rotas pelo começo do endereço", () => {
    expect(getRouteSettings("/pagamentos/cartao").label).toBe("Pagamento");
    expect(getRouteSettings("/redefinir-senha").label).toBe("Redefinir senha");
    expect(getRouteSettings("/acomodacoes").label).toBe("Acomodações");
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
