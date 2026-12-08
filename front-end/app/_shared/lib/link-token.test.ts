// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { forgetLinkToken, readLinkToken, storedLinkToken, storeLinkToken } from "./link-token";

afterEach(() => window.sessionStorage.clear());

describe("readLinkToken", () => {
  it("lê o token do fragmento e decodifica o valor", () => {
    expect(readLinkToken("#token=token%2Dteste&next=1")).toBe("token-teste");
  });

  it("devolve null quando o fragmento não contém token", () => {
    expect(readLinkToken("#secao")).toBeNull();
    expect(readLinkToken("#token=")).toBeNull();
  });
});

describe("o token guardado na aba", () => {
  it("guarda, lê e esquece por chave", () => {
    expect(storedLinkToken("aegir:teste")).toBeNull();
    storeLinkToken("aegir:teste", "abc");
    expect(storedLinkToken("aegir:teste")).toBe("abc");
    expect(storedLinkToken("aegir:outra")).toBeNull();
    forgetLinkToken("aegir:teste");
    expect(storedLinkToken("aegir:teste")).toBeNull();
  });
});
