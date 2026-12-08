// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  type Settings,
} from "./settings-options";
import { applySettings, loadSettings, settingsScript } from "./settings-script";

/*
 * Simula a força do aparelho. Os navegadores sem essas informações caem no
 * valor 8 (aparelho forte).
 */
function fakeHardware(cores?: number, memory?: number): void {
  vi.stubGlobal("navigator", {
    hardwareConcurrency: cores,
    deviceMemory: memory,
  });
}

/* Grava Ajustes no localStorage, como o painel faz. */
function save(value: unknown): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
}

afterEach(() => {
  localStorage.clear();
  const root = document.documentElement;
  [...root.attributes].forEach(({ name }) => {
    if (name.startsWith("data-")) root.removeAttribute(name);
  });
  root.removeAttribute("style");
});

describe("loadSettings sem nada salvo", () => {
  it("dá o preset Médio para um aparelho fraco", () => {
    fakeHardware(2, 8);

    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, ...PRESETS.medium });
  });

  it("dá o preset Pesado para um aparelho forte", () => {
    fakeHardware(8, 8);

    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, ...PRESETS.heavy });
  });

  it("trata pouca memória como aparelho fraco", () => {
    fakeHardware(8, 4);

    expect(loadSettings().letters).toBe(false);
  });

  it("trata um navegador que não informa nada como aparelho forte", () => {
    fakeHardware(undefined, undefined);

    expect(loadSettings().letters).toBe(true);
  });
});

describe("loadSettings com Ajustes salvos", () => {
  it("mantém o que foi salvo e completa o resto com o padrão", () => {
    fakeHardware(8, 8);
    save({ font: "easy" });

    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, font: "easy" });
  });

  it('migra o antigo "photoCut" para o recorte em fragmentos', () => {
    save({ photoCut: true });

    const settings = loadSettings();

    expect(settings.photoShape).toBe("fragment");
    expect(settings).not.toHaveProperty("photoCut");
  });

  it('não troca um formato já escolhido por causa do "photoCut"', () => {
    save({ photoShape: "arch", photoCut: true });

    expect(loadSettings().photoShape).toBe("arch");
  });

  it("ignora um JSON quebrado e volta ao padrão do aparelho", () => {
    fakeHardware(2, 2);
    localStorage.setItem(SETTINGS_KEY, "{quebrado");

    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, ...PRESETS.medium });
  });

  it("devolve ao padrão as cores que saíram (Madeira, Areia e Terracota)", () => {
    save({ cursorColor: "wood", touchColor: "sand", focusColor: "clay" });

    const settings = loadSettings();

    expect(settings.cursorColor).toBe(DEFAULT_SETTINGS.cursorColor);
    expect(settings.touchColor).toBe(DEFAULT_SETTINGS.touchColor);
    expect(settings.focusColor).toBe(DEFAULT_SETTINGS.focusColor);
  });

  it("mantém uma cor que continua existindo", () => {
    save({ cursorColor: "moss", focusColor: "sea" });

    const settings = loadSettings();

    expect(settings.cursorColor).toBe("moss");
    expect(settings.focusColor).toBe("sea");
  });

  it('apaga o antigo "reduceMotion", que agora vem só do sistema', () => {
    save({ reduceMotion: true, font: "easy" });

    const settings = loadSettings();

    expect(settings).not.toHaveProperty("reduceMotion");
    expect(settings.font).toBe("easy");
  });

  it("dá a quem salvou antes do peso das fotos o nível do preset que tinha", () => {
    save({ ...DEFAULT_SETTINGS, ...PRESETS.light, photoQuality: undefined });
    expect(loadSettings().photoQuality).toBe("light");

    save({ ...DEFAULT_SETTINGS, ...PRESETS.heavy, photoQuality: undefined });
    expect(loadSettings().photoQuality).toBe("heavy");

    save({ ...DEFAULT_SETTINGS, ...PRESETS.medium, photoQuality: undefined });
    expect(loadSettings().photoQuality).toBe("medium");
  });

  it("não troca um peso de fotos já salvo", () => {
    save({ ...DEFAULT_SETTINGS, letters: true, photoQuality: "light" });

    expect(loadSettings().photoQuality).toBe("light");
  });

  it('apaga o antigo "progressBar", que saiu dos Ajustes', () => {
    save({ progressBar: false, font: "easy" });

    const settings = loadSettings();

    expect(settings).not.toHaveProperty("progressBar");
    expect(settings.font).toBe("easy");
  });
});

describe("applySettings", () => {
  const custom: Settings = {
    ...DEFAULT_SETTINGS,
    cursor: "ring",
    cursorColor: "moss",
    focusColor: "sea",
  };

  it("escreve cada Ajuste no <html>", () => {
    applySettings(custom);
    const root = document.documentElement;

    expect(root.dataset.cursor).toBe("ring");
    expect(root.dataset.font).toBe("classic");
    expect(root.hasAttribute("data-high-contrast")).toBe(false);
    const style = root.style;
    expect(style.getPropertyValue("--cursor-color")).toBe("var(--color-moss)");
    expect(style.getPropertyValue("--color-focus")).toBe("var(--color-sea)");
  });

  it("usa os mesmos nomes de atributo que o CSS lê", () => {
    applySettings(DEFAULT_SETTINGS);
    const root = document.documentElement;

    expect(root.getAttribute("data-cursor")).toBe(DEFAULT_SETTINGS.cursor);
    expect(root.getAttribute("data-touch")).toBe(DEFAULT_SETTINGS.touch);
    expect(root.getAttribute("data-focus")).toBe(DEFAULT_SETTINGS.focus);
    expect(root.getAttribute("data-text-size")).toBe(DEFAULT_SETTINGS.textSize);
    expect(root.getAttribute("data-speed")).toBe(DEFAULT_SETTINGS.speed);
    expect(root.getAttribute("data-photo-shape")).toBe(DEFAULT_SETTINGS.photoShape);
    expect(root.getAttribute("data-footer")).toBe(DEFAULT_SETTINGS.footer);
    expect(root.getAttribute("data-font")).toBe(DEFAULT_SETTINGS.font);
    expect(root.getAttribute("data-photo-quality")).toBe(DEFAULT_SETTINGS.photoQuality);
  });

  it("liga e desliga cada chave sem valor (letras, contraste, foco forte)", () => {
    const on = { ...custom, letters: true, highContrast: true, strongFocus: true };
    const root = document.documentElement;

    applySettings(on);
    expect(root.hasAttribute("data-letters")).toBe(true);
    expect(root.hasAttribute("data-high-contrast")).toBe(true);
    expect(root.hasAttribute("data-strong-focus")).toBe(true);

    applySettings({ ...on, letters: false, highContrast: false, strongFocus: false });
    expect(root.hasAttribute("data-letters")).toBe(false);
    expect(root.hasAttribute("data-high-contrast")).toBe(false);
    expect(root.hasAttribute("data-strong-focus")).toBe(false);
  });

  it('remove a cor de foco própria quando ela volta a ser "Tinta"', () => {
    applySettings(custom);
    applySettings({ ...custom, focusColor: "ink" });
    const root = document.documentElement;

    expect(root.style.getPropertyValue("--color-focus")).toBe("");
  });
});

describe("settingsScript", () => {
  it("roda sozinho, como o script do <head> antes da primeira pintura", () => {
    save({ font: "modern", speed: "fast" });

    new Function(settingsScript)();
    const root = document.documentElement;

    expect(root.dataset.font).toBe("modern");
    expect(root.dataset.speed).toBe("fast");
  });

  it("marca o peso das fotos no <html> antes da primeira pintura", () => {
    save({ ...DEFAULT_SETTINGS, ...PRESETS.light });

    new Function(settingsScript)();

    expect(document.documentElement.dataset.photoQuality).toBe("light");
  });

  it("migra Ajustes antigos sem depender de nenhum import", () => {
    save({ cursorColor: "wood", reduceMotion: true });

    new Function(settingsScript)();
    const root = document.documentElement;

    expect(root.style.getPropertyValue("--cursor-color")).toBe("var(--color-ink)");
    expect(root.hasAttribute("data-reduce-motion")).toBe(false);
  });
});
