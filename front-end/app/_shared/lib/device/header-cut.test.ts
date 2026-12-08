import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DESKTOP_HEADER_QUERY,
  HEADER_DESKTOP_PX,
  HEADER_LARGE_TEXT_MAX_PX,
  isPhoneHeader,
  LARGE_TEXT_BAND_QUERY,
  PHONE_QUERY,
} from "./header-cut";

const BREAKPOINTS = readFileSync(new URL("../../../_styles/tools/_breakpoints.scss", import.meta.url), "utf8");

/* O valor em px de uma variável do _breakpoints.scss. */
function scssPx(name: string): number {
  const match = new RegExp(String.raw`\$${name}:\s*(\d+)px;`).exec(BREAKPOINTS);
  if (!match) throw new Error(`$${name} não está em _breakpoints.scss`);
  return Number(match[1]);
}

describe("header-cut", () => {
  it("usa os mesmos números do SCSS", () => {
    expect(HEADER_DESKTOP_PX).toBe(scssPx("header-desktop"));
    expect(HEADER_LARGE_TEXT_MAX_PX).toBe(scssPx("header-large-text-max"));
  });

  it("monta as media queries a partir deles", () => {
    expect(PHONE_QUERY).toBe("(max-width: 879px)");
    expect(DESKTOP_HEADER_QUERY).toBe("(min-width: 880px)");
    expect(LARGE_TEXT_BAND_QUERY).toBe("(min-width: 880px) and (max-width: 1023px)");
  });

  it("o celular vale abaixo do corte, ou na faixa só com texto Grande ou Maior", () => {
    expect(isPhoneHeader(true, false, "normal")).toBe(true);
    expect(isPhoneHeader(false, true, "large")).toBe(true);
    expect(isPhoneHeader(false, true, "larger")).toBe(true);
    expect(isPhoneHeader(false, true, "normal")).toBe(false);
    expect(isPhoneHeader(false, true, undefined)).toBe(false);
    expect(isPhoneHeader(false, false, "larger")).toBe(false);
  });
});
