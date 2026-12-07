import { describe, expect, it } from "vitest";
import { tvScript } from "./_shared/lib/device/tv-script";
import { settingsScript } from "./_shared/panels/settings-panel/settings-utils/settings-script";

/*
 * O que uma TV antiga não lê. Uma sintaxe nova faz o navegador descartar o
 * <script> inteiro (o try de dentro não pega um SyntaxError), e uma API nova
 * quebra o script no meio. Nos dois casos os Ajustes ou a marca da TV não
 * chegam ao <html>.
 */
const MODERN_JS: readonly [string, RegExp][] = [
  ["arrow function", /=>/],
  ["const ou let", /\b(?:const|let)\s/],
  ["template literal", /`/],
  ["optional chaining", /\?\.(?!\d)/],
  ["nullish coalescing", /\?\?/],
  ["spread", /\.\.\./],
  ["dataset", /\.dataset\b/],
  ["toggleAttribute", /\btoggleAttribute\b/],
  ["Object.assign", /\bObject\.assign\b/],
];

/* O nome de cada sintaxe nova que aparece no texto do script. */
function modernParts(script: string): string[] {
  return MODERN_JS.filter(([, pattern]) => pattern.test(script)).map(([name]) => name);
}

/*
 * Os dois scripts que o layout.tsx põe no <head> rodam antes do React, em
 * qualquer navegador, inclusive o de uma TV velha.
 */
describe("scripts do <head>", () => {
  it("o settingsScript usa só JavaScript antigo", () => {
    expect(modernParts(settingsScript)).toEqual([]);
  });

  it("o tvScript usa só JavaScript antigo", () => {
    expect(modernParts(tvScript)).toEqual([]);
  });
});
