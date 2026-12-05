// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE, writeProfile, type GuestProfile } from "./guest-profile";
import { useGuestProfile } from "./useGuestProfile";

const EMAIL = "ana@email.com";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("useGuestProfile", () => {
  it("começa no padrão para quem nunca mexeu", () => {
    const { result } = renderHook(() => useGuestProfile(EMAIL));
    expect(result.current[0]).toEqual(DEFAULT_PROFILE);
  });

  it("update grava só o que mudou e redesenha", () => {
    const { result } = renderHook(() => useGuestProfile(EMAIL));

    act(() => {
      result.current[1]({ avatar: { kind: "icon", id: "moon" } });
    });
    act(() => {
      result.current[1]({ phrase: "Mar" });
    });

    expect(result.current[0]).toEqual({
      ...DEFAULT_PROFILE,
      phrase: "Mar",
      avatar: { kind: "icon", id: "moon" },
    });
  });

  it("dois leitores da mesma conta veem a mesma mudança (header e painel)", () => {
    const header = renderHook(() => useGuestProfile(EMAIL));
    const panel = renderHook(() => useGuestProfile(EMAIL));

    act(() => {
      panel.result.current[1]({ avatar: { kind: "icon", id: "orion" } });
    });

    expect(header.result.current[0].avatar).toEqual({ kind: "icon", id: "orion" });
  });

  it("na hidratação começa no padrão (como no servidor), sem erro do React", () => {
    const saved: GuestProfile = { ...DEFAULT_PROFILE, phrase: "Salva" };
    writeProfile(EMAIL, saved);
    const consoleError = vi.spyOn(console, "error");
    const seen: GuestProfile[] = [];

    const { result } = renderHook(
      () => {
        const [profile] = useGuestProfile(EMAIL);
        seen.push(profile);
        return profile;
      },
      { hydrate: true },
    );

    expect(seen[0]).toEqual(DEFAULT_PROFILE);
    expect(result.current).toEqual(saved);
    expect(consoleError).not.toHaveBeenCalled();
  });
});
