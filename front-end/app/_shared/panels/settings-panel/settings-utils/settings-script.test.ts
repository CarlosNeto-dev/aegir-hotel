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
});

describe("applySettings", () => {
  const custom: Settings = {
    ...DEFAULT_SETTINGS,
    cursor: "ring",
    progressBar: false,
    reduceMotion: true,
    cursorColor: "moss",
    focusColor: "clay",
  };

  it("escreve cada Ajuste no <html>", () => {
    applySettings(custom);
    const root = document.documentElement;

    expect(root.dataset.cursor).toBe("ring");
    expect(root.dataset.progressBar).toBe("off");
    expect(root.dataset.font).toBe("classic");
    expect(root.hasAttribute("data-reduce-motion")).toBe(true);
    expect(root.hasAttribute("data-high-contrast")).toBe(false);
    const style = root.style;
    expect(style.getPropertyValue("--cursor-color")).toBe("var(--color-moss)");
    expect(style.getPropertyValue("--color-focus")).toBe("var(--color-clay)");
  });

  it('remove a cor de foco própria quando ela volta a ser "Tinta"', () => {
    applySettings(custom);
    applySettings({ ...custom, focusColor: "ink", reduceMotion: false });
    const root = document.documentElement;

    expect(root.style.getPropertyValue("--color-focus")).toBe("");
    expect(root.hasAttribute("data-reduce-motion")).toBe(false);
  });
});

describe("settingsScript", () => {
  it("roda sozinho, como o script do <head> antes da primeira pintura", () => {
    save({ font: "modern", speed: "fast", reduceMotion: true });

    new Function(settingsScript)();
    const root = document.documentElement;

    expect(root.dataset.font).toBe("modern");
    expect(root.dataset.speed).toBe("fast");
    expect(root.dataset.progressBar).toBe("on");
    expect(root.hasAttribute("data-reduce-motion")).toBe(true);
  });
});
