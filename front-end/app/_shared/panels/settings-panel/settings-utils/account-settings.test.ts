import { describe, expect, it } from "vitest";
import { accountChange, deviceChoices, fromAccount } from "./account-settings";
import { DEFAULT_SETTINGS } from "./settings-options";

describe("deviceChoices", () => {
  it("leva o tema e deixa no aparelho a rolagem suave, as letras e a velocidade", () => {
    const device = deviceChoices({ ...DEFAULT_SETTINGS, speed: "slow" }, "dark");

    expect(device.theme).toBe("dark");
    expect(device.cursor).toBe(DEFAULT_SETTINGS.cursor);
    expect(device).not.toHaveProperty("smoothScroll");
    expect(device).not.toHaveProperty("letters");
    expect(device).not.toHaveProperty("speed");
  });
});

describe("fromAccount", () => {
  it("põe o que a conta escolheu por cima e mantém o resto do aparelho", () => {
    const local = { ...DEFAULT_SETTINGS, font: "modern" as const, speed: "slow" as const };

    expect(fromAccount(local, { font: "easy", highContrast: true, theme: "dark" })).toEqual({
      ...local,
      font: "easy",
      highContrast: true,
    });
  });

  it("não traz o tema para os Ajustes", () => {
    expect(fromAccount(DEFAULT_SETTINGS, { theme: "dark" })).not.toHaveProperty("theme");
  });
});

describe("accountChange", () => {
  const device = deviceChoices(DEFAULT_SETTINGS, "light");

  it("com a conta vazia, manda tudo o que o aparelho tem", () => {
    expect(accountChange(device, {})).toEqual(device);
  });

  it("manda só o que a conta não tem igual", () => {
    const saved = { ...device, footer: "shell" as const, theme: "dark" as const };

    expect(accountChange(device, saved)).toEqual({ footer: "simple", theme: "light" });
  });

  it("não manda nada quando os dois batem", () => {
    expect(accountChange(device, { ...device })).toEqual({});
  });
});
