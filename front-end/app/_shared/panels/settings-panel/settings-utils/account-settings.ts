import type { Preferences } from "@/app/_shared/lib/api/endpoints/preferences";
import type { Theme } from "@/app/_shared/lib/theme/theme-switch";
import type { Settings } from "./settings-options";

/*
 * Os Ajustes que a conta guarda. Rolagem suave, efeito das letras e
 * velocidade ficam só no aparelho: dependem da força dele, não da pessoa.
 */
export const ACCOUNT_KEYS = [
  "cursor",
  "cursorColor",
  "touch",
  "touchColor",
  "focus",
  "focusColor",
  "font",
  "textSize",
  "highContrast",
  "strongFocus",
  "footer",
  "photoShape",
] as const satisfies readonly (keyof Settings)[];

/* Uma chave da lista acima: uma chave nova na lista já vale aqui. */
type AccountKey = (typeof ACCOUNT_KEYS)[number];

/* O que o aparelho tem agora, no formato da conta: os Ajustes dela e o tema. */
export type DeviceChoices = Pick<Settings, AccountKey> & { theme: Theme };

/* Recorta dos Ajustes (e do tema) só o que a conta guarda. */
export function deviceChoices(settings: Settings, theme: Theme): DeviceChoices {
  const picked = Object.fromEntries(ACCOUNT_KEYS.map((key) => [key, settings[key]]));
  return { ...(picked as Pick<Settings, AccountKey>), theme };
}

/*
 * "A conta vence": o que ela já tem escolhido passa por cima do aparelho; o
 * resto fica como está. O tema sai daqui, porque não mora nos Ajustes. Se a
 * API ganhar um valor que a tela não conhece, o retorno deixa de compilar.
 */
export function fromAccount(settings: Settings, saved: Preferences): Settings {
  const { theme: _theme, ...chosen } = saved;
  return { ...settings, ...chosen };
}

/*
 * O que mandar para a conta: cada escolha do aparelho que ela não tem igual.
 * Logo depois do login, isso preenche os campos ainda vazios da conta; depois,
 * leva só a mudança que a pessoa acabou de fazer.
 */
export function accountChange(device: DeviceChoices, saved: Preferences): Preferences {
  const differs = Object.entries(device).filter(
    ([key, value]) => saved[key as keyof Preferences] !== value,
  );
  return Object.fromEntries(differs) as Preferences;
}
