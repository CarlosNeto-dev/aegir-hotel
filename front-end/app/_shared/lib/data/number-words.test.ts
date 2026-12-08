import { describe, expect, it } from "vitest";
import { capitalize, fillTemplate, numberWords, plural } from "./number-words";

describe("numberWords", () => {
  it.each([
    [0, "zero"],
    [6, "seis"],
    [14, "quatorze"],
    [20, "vinte"],
    [23, "vinte e três"],
    [60, "sessenta"],
    [99, "noventa e nove"],
  ])("escreve %i como %s", (value, words) => {
    expect(numberWords(value)).toBe(words);
  });

  it("usa o feminino de um e dois, também nas dezenas", () => {
    expect(numberWords(1, true)).toBe("uma");
    expect(numberWords(2, true)).toBe("duas");
    expect(numberWords(32, true)).toBe("trinta e duas");
    expect(numberWords(6, true)).toBe("seis");
  });

  it("volta aos algarismos fora de 0 a 99 e com fração", () => {
    expect(numberWords(100)).toBe("100");
    expect(numberWords(-1)).toBe("-1");
    expect(numberWords(2.5)).toBe("2.5");
  });
});

describe("capitalize", () => {
  it("põe só a primeira letra em maiúscula", () => {
    expect(capitalize("seis lugares")).toBe("Seis lugares");
    expect(capitalize("")).toBe("");
  });
});

describe("fillTemplate", () => {
  it("troca cada {chave} pelo valor", () => {
    expect(fillTemplate("{n} noites, {who}", { n: 4, who: "duas pessoas" })).toBe("4 noites, duas pessoas");
  });

  it("deixa como está a chave sem valor", () => {
    expect(fillTemplate("{n} e {m}", { n: 1 })).toBe("1 e {m}");
  });
});

describe("plural", () => {
  it("usa o singular só para 1", () => {
    expect(plural(1, "noite", "noites")).toBe("1 noite");
    expect(plural(0, "cancelada", "canceladas")).toBe("0 canceladas");
    expect(plural(6, "noite", "noites")).toBe("6 noites");
  });
});
