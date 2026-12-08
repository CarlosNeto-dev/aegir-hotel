"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SETTINGS,
  PRESETS,
  SETTINGS_KEY,
  matchPreset,
  type PresetId,
  type Settings,
} from "../settings-utils/settings-options";
import { useAccountSettings } from "../settings-hooks/useAccountSettings";
import { applySettings, loadSettings } from "../settings-utils/settings-script";

/*
 * ready diz que os Ajustes salvos já foram lidos; preset é a predefinição que
 * eles repetem, ou null quando algo foi mudado à mão.
 */
type SettingsContextValue = {
  settings: Settings;
  ready: boolean;
  preset: PresetId | null;
  update: <Key extends keyof Settings>(key: Key, value: Settings[Key]) => void;
  applyPreset: (id: PresetId) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

/*
 * Os Ajustes do site. O primeiro render usa os padrões, porque o servidor
 * não lê o localStorage; logo depois entram os salvos. O <html> já recebeu
 * esses valores antes, pelo settingsScript do <head>. Daí em diante, cada
 * mudança vai para o <html>, para o localStorage e, logado, para a conta
 * (useAccountSettings).
 */
export default function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
    setReady(true);
  }, []);

  useAccountSettings(settings, ready, setSettings);

  useEffect(() => {
    if (!ready) return;
    applySettings(settings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }, [ready, settings]);

  const update = useCallback(
    <Key extends keyof Settings>(key: Key, value: Settings[Key]) =>
      setSettings((current) => ({ ...current, [key]: value })),
    [],
  );

  const applyPreset = useCallback(
    (id: PresetId) => setSettings((current) => ({ ...current, ...PRESETS[id] })),
    [],
  );

  const value = useMemo(
    () => ({ settings, ready, preset: matchPreset(settings), update, applyPreset }),
    [settings, ready, update, applyPreset],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

/*
 * Os Ajustes, ou null fora do SettingsProvider. Para quem só lê um valor e
 * tem um padrão próprio (as fotos, que também aparecem em testes soltos).
 */
export function useOptionalSettings() {
  return useContext(SettingsContext);
}

/* Os Ajustes e as ações deles. Fora do SettingsProvider, é erro de montagem. */
export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings precisa estar dentro do SettingsProvider");
  }
  return context;
}
