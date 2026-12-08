// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";
import { usePhotoQuality } from "./usePhotoQuality";

type Fake = { settings: Settings; ready: boolean } | null;
let fake: Fake = null;

vi.mock("@/app/_shared/panels/settings-panel/SettingsProvider/useOptionalSettings", () => ({
  useOptionalSettings: () => fake,
}));

function withLevel(photoQuality: Settings["photoQuality"], ready = true): Fake {
  return { settings: { ...DEFAULT_SETTINGS, photoQuality }, ready };
}

afterEach(() => {
  fake = null;
});

describe("usePhotoQuality", () => {
  it("é o Médio até os Ajustes salvos chegarem, e o salvo depois", () => {
    fake = withLevel("light", false);
    const { result, rerender } = renderHook(() => usePhotoQuality());
    expect(result.current).toBe("medium");

    fake = withLevel("light");
    rerender();
    expect(result.current).toBe("light");
  });
});
