import { describe, expect, it } from "vitest";
import {
  COLOR_OPTIONS,
  CURSOR_OPTIONS,
  DEFAULT_SETTINGS,
  FOCUS_OPTIONS,
  FONT_OPTIONS,
  FOOTER_OPTIONS,
  PHOTO_SHAPE_OPTIONS,
  PRESETS,
  SPEED_OPTIONS,
  TEXT_SIZE_OPTIONS,
  TOUCH_OPTIONS,
  demoVideo,
  matchPreset,
} from "./settings-options";

/* Os ids de uma lista de opções dos Ajustes. */
function ids(options: readonly { id: string }[]): string[] {
  return options.map(({ id }) => id);
}

describe("matchPreset", () => {
  it("reconhece cada preset", () => {
    const light = { ...DEFAULT_SETTINGS, ...PRESETS.light };
    const heavy = { ...DEFAULT_SETTINGS, ...PRESETS.heavy };

    expect(matchPreset(DEFAULT_SETTINGS)).toBe("medium");
    expect(matchPreset(light)).toBe("light");
    expect(matchPreset(heavy)).toBe("heavy");
  });

  it("não aponta preset quando um valor dele mudou", () => {
    expect(matchPreset({ ...DEFAULT_SETTINGS, cursor: "ring" })).toBeNull();
  });
});

describe("o peso das fotos em cada preset", () => {
  it("Leve, Médio e Pesado levam as fotos do mesmo nível", () => {
    expect(PRESETS.light.photoQuality).toBe("light");
    expect(PRESETS.medium.photoQuality).toBe("medium");
    expect(PRESETS.heavy.photoQuality).toBe("heavy");
  });

  it("o padrão é o Médio", () => {
    expect(DEFAULT_SETTINGS.photoQuality).toBe("medium");
  });
});

describe("os valores usam opções que existem", () => {
  it("nos presets", () => {
    Object.values(PRESETS).forEach((preset) => {
      expect(ids(CURSOR_OPTIONS)).toContain(preset.cursor);
      expect(ids(PHOTO_SHAPE_OPTIONS)).toContain(preset.photoShape);
      expect(ids(SPEED_OPTIONS)).toContain(preset.speed);
    });
  });

  it("no padrão", () => {
    expect(ids(TOUCH_OPTIONS)).toContain(DEFAULT_SETTINGS.touch);
    expect(ids(FOCUS_OPTIONS)).toContain(DEFAULT_SETTINGS.focus);
    expect(ids(TEXT_SIZE_OPTIONS)).toContain(DEFAULT_SETTINGS.textSize);
    expect(ids(FOOTER_OPTIONS)).toContain(DEFAULT_SETTINGS.footer);
    expect(ids(FONT_OPTIONS)).toContain(DEFAULT_SETTINGS.font);
    expect(ids(COLOR_OPTIONS)).toContain(DEFAULT_SETTINGS.cursorColor);
    expect(ids(COLOR_OPTIONS)).toContain(DEFAULT_SETTINGS.focusColor);
  });
});

describe("demoVideo", () => {
  it("monta o caminho do vídeo de demonstração, sem extensão", () => {
    expect(demoVideo("cursor", "ring")).toBe("/videos/settings/cursor-ring");
  });
});
