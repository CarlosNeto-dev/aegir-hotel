// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Preferences } from "@/app/_shared/lib/api/endpoints/preferences";
import { deviceChoices } from "@/app/_shared/panels/settings-panel/settings-utils/account-settings";
import { DEFAULT_SETTINGS, type Settings } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";

const { auth, fetchPreferences, changePreferences } = vi.hoisted(() => ({
  auth: { guest: null as { email: string } | null },
  fetchPreferences: vi.fn(),
  changePreferences: vi.fn(),
}));

vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => auth,
}));

vi.mock("@/app/_shared/lib/api/endpoints/preferences", () => ({
  fetchPreferences,
  changePreferences,
}));

import { applyTheme, currentTheme, settleTheme } from "@/app/_shared/lib/theme/theme-switch";
import { useAccountSettings } from "./useAccountSettings";

type Props = { settings: Settings; ready: boolean };

/* Uma promessa que o teste resolve quando quiser (o PATCH "no ar"). */
function deferred<Value>() {
  let resolve!: (value: Value) => void;
  const promise = new Promise<Value>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/* A conta inteira igual aos padrões do aparelho (tema claro), com as mudanças dadas. */
function deviceSaved(change: Preferences): Preferences {
  return { ...deviceChoices(DEFAULT_SETTINGS, "light"), ...change };
}

/* A conta respondendo o que tem; o PATCH devolve a conta com a mudança aplicada. */
function account(saved: Preferences) {
  let current = { ...saved };
  fetchPreferences.mockResolvedValue({ ok: true, preferences: current });
  changePreferences.mockImplementation(async (change: Preferences) => {
    current = { ...current, ...change };
    return { ok: true, preferences: current };
  });
}

function setup(settings: Settings = DEFAULT_SETTINGS) {
  const replace = vi.fn();
  const view = renderHook(
    ({ settings, ready }: Props) => useAccountSettings(settings, ready, replace),
    { initialProps: { settings, ready: true } },
  );
  return { replace, view };
}

/* Deixa as promessas da leitura e do envio terminarem. */
async function settle() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  auth.guest = null;
  document.documentElement.dataset.theme = "light";
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  // Nenhuma troca de tema fica no ar para o próximo teste.
  settleTheme();
  delete (document as Partial<Document>).startViewTransition;
  fetchPreferences.mockReset();
  changePreferences.mockReset();
});

describe("useAccountSettings", () => {
  it("sem conta, não fala com a API", async () => {
    const { view } = setup();

    view.rerender({ settings: { ...DEFAULT_SETTINGS, font: "easy" }, ready: true });
    await settle();

    expect(fetchPreferences).not.toHaveBeenCalled();
    expect(changePreferences).not.toHaveBeenCalled();
  });

  it("espera os Ajustes do aparelho ficarem prontos", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    const replace = vi.fn();

    renderHook(() => useAccountSettings(DEFAULT_SETTINGS, false, replace));
    await settle();

    expect(fetchPreferences).not.toHaveBeenCalled();
  });

  it("no login, a conta vence e o que ela não tem recebe o valor do aparelho", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    auth.guest = { email: "ana@exemplo.com" };
    account({ font: "easy", theme: "dark" });
    const local: Settings = { ...DEFAULT_SETTINGS, font: "modern", footer: "shell" };

    const { replace } = setup(local);
    await settle();

    expect(replace).toHaveBeenCalledWith({ ...local, font: "easy" });
    expect(currentTheme()).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");

    const sent = changePreferences.mock.calls[0][0];
    expect(sent).toMatchObject({ footer: "shell", cursor: local.cursor });
    expect(sent).not.toHaveProperty("font");
    expect(sent).not.toHaveProperty("theme");
    expect(sent).not.toHaveProperty("speed");
  });

  it("o tema da conta chega com o círculo, e o envio não devolve o tema velho", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    let reveal = (): void => {};
    document.startViewTransition = vi.fn((update: () => void) => {
      reveal = update;
      return {
        ready: Promise.resolve(),
        finished: new Promise<void>(() => {}),
        updateCallbackDone: Promise.resolve(),
        skipTransition: () => {},
      };
    }) as unknown as typeof document.startViewTransition;
    auth.guest = { email: "ana@exemplo.com" };
    account({ theme: "dark" });

    setup();
    await settle();

    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    expect(currentTheme()).toBe("light");
    expect(changePreferences.mock.calls[0][0]).not.toHaveProperty("theme");

    act(() => reveal());
    await settle();

    expect(currentTheme()).toBe("dark");
    expect(changePreferences).toHaveBeenCalledTimes(1);
  });

  it("com a conta já completa e igual, não envia nada", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account(deviceSaved({}));

    setup();
    await settle();

    expect(changePreferences).not.toHaveBeenCalled();
  });

  it("depois do login, cada mudança leva só o que mudou", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    const { view } = setup();
    await settle();
    changePreferences.mockClear();

    view.rerender({ settings: { ...DEFAULT_SETTINGS, textSize: "larger" }, ready: true });
    await settle();

    expect(changePreferences).toHaveBeenCalledTimes(1);
    expect(changePreferences).toHaveBeenCalledWith({ textSize: "larger" });
  });

  it("a velocidade, as letras e a rolagem suave ficam no aparelho", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    const { view } = setup();
    await settle();
    changePreferences.mockClear();

    view.rerender({
      settings: { ...DEFAULT_SETTINGS, speed: "slow", letters: true, smoothScroll: false },
      ready: true,
    });
    await settle();

    expect(changePreferences).not.toHaveBeenCalled();
  });

  it("o tema escolhido vai para a conta; o do sistema mudando, não", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    setup();
    await settle();
    changePreferences.mockClear();

    act(() => applyTheme("dark", false));
    await settle();
    expect(changePreferences).not.toHaveBeenCalled();

    act(() => applyTheme("dark"));
    await settle();
    expect(changePreferences).toHaveBeenCalledWith({ theme: "dark" });
  });

  it("mudanças durante um envio saem juntas num envio só, depois dele", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    const { view } = setup();
    await settle();
    changePreferences.mockClear();

    const first = deferred<{ ok: true; preferences: Preferences }>();
    changePreferences.mockImplementationOnce(() => first.promise);

    view.rerender({ settings: { ...DEFAULT_SETTINGS, font: "easy" }, ready: true });
    view.rerender({ settings: { ...DEFAULT_SETTINGS, font: "easy", footer: "shell" }, ready: true });
    view.rerender({
      settings: { ...DEFAULT_SETTINGS, font: "easy", footer: "shell", textSize: "large" },
      ready: true,
    });
    expect(changePreferences).toHaveBeenCalledTimes(1);

    const saved = deviceSaved({ font: "easy" });
    await act(async () => first.resolve({ ok: true, preferences: saved }));
    await settle();

    expect(changePreferences).toHaveBeenCalledTimes(2);
    expect(changePreferences).toHaveBeenLastCalledWith({ footer: "shell", textSize: "large" });
  });

  it("se a leitura falhar, nada é enviado e o aparelho fica como está", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchPreferences.mockResolvedValue({ ok: false });

    const { replace, view } = setup();
    await settle();
    view.rerender({ settings: { ...DEFAULT_SETTINGS, font: "easy" }, ready: true });
    await settle();

    expect(replace).not.toHaveBeenCalled();
    expect(changePreferences).not.toHaveBeenCalled();
  });

  it("ao sair, as mudanças ficam só no aparelho", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    account({});
    const { view } = setup();
    await settle();
    changePreferences.mockClear();

    auth.guest = null;
    view.rerender({ settings: DEFAULT_SETTINGS, ready: true });
    view.rerender({ settings: { ...DEFAULT_SETTINGS, font: "easy" }, ready: true });
    await settle();

    expect(changePreferences).not.toHaveBeenCalled();
  });
});
