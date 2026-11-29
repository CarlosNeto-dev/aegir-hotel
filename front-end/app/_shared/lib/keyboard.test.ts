// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { isBackKey, isTyping } from "./keyboard";

/*
 * Cria uma tecla vinda de um elemento. O keyCode não entra no construtor do
 * KeyboardEvent, então vai por defineProperty (é assim que as TVs mandam o
 * "Voltar" com 10009 e 461).
 */
function press(key: string, target: Element = document.body, keyCode = 0) {
  const event = new KeyboardEvent("keydown", { key });
  Object.defineProperty(event, "keyCode", { value: keyCode });
  Object.defineProperty(event, "target", { value: target });
  return event;
}

/* Cria um elemento solto, como se estivesse na página. */
function element(html: string): HTMLElement {
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  return box.firstElementChild as HTMLElement;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("isTyping", () => {
  it.each([
    '<input type="text">',
    "<textarea></textarea>",
    "<select></select>",
    '<div role="slider"></div>',
    '<div role="listbox"></div>',
    '<div role="radiogroup"></div>',
  ])("reconhece %s como lugar de digitar ou escolher", (html) => {
    expect(isTyping(element(html))).toBe(true);
  });

  it("reconhece um texto editável (contenteditable)", () => {
    const editor = element('<div contenteditable="true"></div>');
    // O jsdom não calcula o isContentEditable; o navegador calcula.
    Object.defineProperty(editor, "isContentEditable", { value: true });

    expect(isTyping(editor)).toBe(true);
  });

  it("não reconhece um botão nem a página", () => {
    expect(isTyping(element("<button>OK</button>"))).toBe(false);
    expect(isTyping(document.body)).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});

describe("isBackKey", () => {
  it.each(["Escape", "Backspace", "BrowserBack", "GoBack"])(
    "reconhece %s como Voltar",
    (key) => {
      expect(isBackKey(press(key))).toBe(true);
    },
  );

  it("reconhece os códigos das TVs Samsung (10009) e LG (461)", () => {
    expect(isBackKey(press("Unidentified", document.body, 10009))).toBe(true);
    expect(isBackKey(press("Unidentified", document.body, 461))).toBe(true);
  });

  it("não trata o Backspace dentro de um campo como Voltar", () => {
    const field = element('<input type="text">');

    expect(isBackKey(press("Backspace", field))).toBe(false);
  });

  it("continua tratando o Escape dentro de um campo como Voltar", () => {
    const field = element('<input type="text">');

    expect(isBackKey(press("Escape", field))).toBe(true);
  });

  it("não trata outras teclas como Voltar", () => {
    expect(isBackKey(press("ArrowLeft"))).toBe(false);
    expect(isBackKey(press("Enter"))).toBe(false);
  });
});
