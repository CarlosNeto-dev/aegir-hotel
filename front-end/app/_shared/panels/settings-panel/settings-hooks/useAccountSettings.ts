"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import {
  changePreferences,
  fetchPreferences,
  type Preferences,
} from "@/app/_shared/lib/api/endpoints/preferences";
import {
  currentTheme,
  onThemeChange,
  settleTheme,
  switchTheme,
  type Theme,
} from "@/app/_shared/lib/theme/theme-switch";
import {
  accountChange,
  deviceChoices,
  fromAccount,
  type DeviceChoices,
} from "@/app/_shared/panels/settings-panel/settings-utils/account-settings";
import type { Settings } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";

/*
 * A ligação com uma conta, do login até a saída. `saved` é o que a conta tem
 * (null até a primeira leitura voltar). Só um envio fica no ar por vez:
 * `pending` lembra que algo mudou enquanto ele ia, para mandar de novo depois.
 */
type Sync = {
  active: boolean;
  saved: Preferences | null;
  sending: boolean;
  pending: boolean;
};

/*
 * Manda à conta o que o aparelho tem de diferente dela. A diferença é
 * calculada na hora do envio, então várias mudanças rápidas viram um PATCH
 * só. Uma falha não é repetida sozinha: a próxima mudança leva tudo o que
 * ainda faltar.
 */
function sendChanges(sync: Sync | null, device: () => DeviceChoices): void {
  if (!sync?.active || !sync.saved) return;

  if (sync.sending) {
    sync.pending = true;
    return;
  }

  const change = accountChange(device(), sync.saved);
  if (Object.keys(change).length === 0) return;

  sync.sending = true;
  changePreferences(change).then((result) => {
    sync.sending = false;
    const again = sync.pending && result.ok;
    sync.pending = false;
    if (result.ok) sync.saved = result.preferences;
    if (again) sendChanges(sync, device);
  });
}

/*
 * Liga os Ajustes e o tema à conta logada. No login, "a conta vence": o que
 * ela já tem escolhido passa por cima do aparelho (e vai para o localStorage,
 * pelo próprio SettingsProvider), e o que ela ainda não tem recebe o valor do
 * aparelho. Depois, cada mudança vai para a conta. Ao sair, o aparelho fica
 * com a última cópia. Sem conta, nada muda: tudo continua só no aparelho.
 */
export function useAccountSettings(
  settings: Settings,
  ready: boolean,
  replace: (next: Settings) => void,
): void {
  const { guest } = useAuth();
  const email = guest?.email ?? null;
  const settingsRef = useRef(settings);
  const syncRef = useRef<Sync | null>(null);
  // O tema para onde o site está indo enquanto o círculo da conta cresce.
  const goingToRef = useRef<Theme | null>(null);
  // Lê pelas referências, então serve igual em qualquer efeito, de qualquer render.
  const device = (): DeviceChoices =>
    deviceChoices(settingsRef.current, goingToRef.current ?? currentTheme());

  useEffect(() => {
    // Só a escolha da pessoa vai para a conta, não o tema do sistema mudando.
    return onThemeChange((theme, saved) => {
      if (goingToRef.current === theme) goingToRef.current = null;
      if (saved) sendChanges(syncRef.current, device);
    });
  }, []);

  useEffect(() => {
    settingsRef.current = settings;
    sendChanges(syncRef.current, device);
  }, [settings]);

  useEffect(() => {
    if (!ready || !email) return;

    const sync: Sync = { active: true, saved: null, sending: false, pending: false };
    syncRef.current = sync;

    fetchPreferences().then((result) => {
      if (!sync.active || !result.ok) return;

      const saved = result.preferences;
      const merged = fromAccount(settingsRef.current, saved);
      // A referência muda já, para o envio abaixo não mandar os valores antigos de volta.
      settingsRef.current = merged;
      replace(merged);

      // Como se a pessoa tivesse clicado: o círculo cresce do canto da tela.
      // Até ele terminar, o envio considera o tema de chegada, não o da tela.
      if (saved.theme && saved.theme !== currentTheme()) {
        goingToRef.current = saved.theme;
        settleTheme();
        switchTheme(saved.theme);
      }

      sync.saved = saved;
      sendChanges(sync, device);
    });

    return () => {
      sync.active = false;
      if (syncRef.current === sync) syncRef.current = null;
    };
  }, [ready, email, replace]);
}
