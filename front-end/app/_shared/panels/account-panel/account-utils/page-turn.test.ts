// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { snapshotPanel, turnKind } from "./page-turn";

describe("turnKind", () => {
  it("vira para a frente ao ir adiante", () => {
    expect(turnKind("signIn", "signUp", false)).toBe("forward");
    expect(turnKind("signIn", "forgotPassword", false)).toBe("forward");
    expect(turnKind("forgotPassword", "emailSent", false)).toBe("forward");
  });

  it("vira para trás ao voltar", () => {
    expect(turnKind("signUp", "signIn", false)).toBe("back");
    expect(turnKind("emailSent", "signIn", false)).toBe("back");
  });

  it("só esmaece de ou para a tela de quem entrou", () => {
    expect(turnKind("signIn", "signedIn", false)).toBe("fade");
    expect(turnKind("signedIn", "signIn", false)).toBe("fade");
  });

  it("só esmaece com menos movimento", () => {
    expect(turnKind("signIn", "signUp", true)).toBe("fade");
  });
});

describe("snapshotPanel", () => {
  it("copia o que foi digitado, sem ids nem papel de diálogo, e inerte", () => {
    const page = document.createElement("div");
    page.id = "painel";
    page.setAttribute("role", "dialog");
    page.innerHTML = '<label for="e">E-mail</label><input id="e" name="email">';
    page.querySelector("input")!.value = "ana@exemplo.com";

    const { copy } = snapshotPanel(page);

    expect(copy.querySelector("input")?.value).toBe("ana@exemplo.com");
    expect(copy.id).toBe("");
    expect(copy.querySelector("[id]")).toBeNull();
    expect(copy.inert).toBe(true);
    expect(copy.getAttribute("aria-hidden")).toBe("true");
    expect(copy.getAttribute("role")).toBeNull();
  });
});
