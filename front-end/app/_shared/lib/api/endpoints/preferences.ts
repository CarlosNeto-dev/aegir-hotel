import { client } from "@/app/_shared/lib/api/core/client";
import type { components } from "@/app/_shared/lib/api/core/schema";

type ApiPreferences = components["schemas"]["Preferencias"];

type ApiChange = components["schemas"]["AlteracaoPreferencias"];

/* Um valor da API sem o null: na tela, "não escolhido" é a chave ausente. */
type Chosen<Value> = Exclude<Value, null | undefined>;

/*
 * As preferências guardadas na conta, com os nomes da tela (os mesmos de
 * Settings, mais o tema). Só aparece o que a pessoa já escolheu: uma chave
 * ausente quer dizer que, naquele campo, vale o que o aparelho tem.
 */
export type Preferences = Partial<{
  theme: Chosen<ApiPreferences["tema"]>;
  cursor: Chosen<ApiPreferences["cursor"]>;
  cursorColor: Chosen<ApiPreferences["cor_cursor"]>;
  touch: Chosen<ApiPreferences["efeito_toque"]>;
  touchColor: Chosen<ApiPreferences["cor_toque"]>;
  focus: Chosen<ApiPreferences["foco"]>;
  focusColor: Chosen<ApiPreferences["cor_foco"]>;
  font: Chosen<ApiPreferences["fonte"]>;
  textSize: Chosen<ApiPreferences["tamanho_texto"]>;
  highContrast: Chosen<ApiPreferences["alto_contraste"]>;
  strongFocus: Chosen<ApiPreferences["foco_reforcado"]>;
  footer: Chosen<ApiPreferences["rodape"]>;
  photoShape: Chosen<ApiPreferences["formato_fotos"]>;
}>;

/*
 * A leitura e a gravação devolvem a mesma coisa: as preferências que a conta
 * tem agora. A tela não precisa saber qual status HTTP veio.
 */
export type PreferencesResult = { ok: true; preferences: Preferences } | { ok: false };

/* Tira as chaves sem valor, para o objeto só ter o que foi escolhido (ou enviado). */
function onlyChosen<Shape extends object>(values: Shape): Shape {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== null && value !== undefined),
  ) as Shape;
}

/* A fronteira com a API: nomes em português lá, em inglês aqui. */
export function toPreferences(api: ApiPreferences): Preferences {
  return onlyChosen<Preferences>({
    theme: api.tema ?? undefined,
    cursor: api.cursor ?? undefined,
    cursorColor: api.cor_cursor ?? undefined,
    touch: api.efeito_toque ?? undefined,
    touchColor: api.cor_toque ?? undefined,
    focus: api.foco ?? undefined,
    focusColor: api.cor_foco ?? undefined,
    font: api.fonte ?? undefined,
    textSize: api.tamanho_texto ?? undefined,
    highContrast: api.alto_contraste ?? undefined,
    strongFocus: api.foco_reforcado ?? undefined,
    footer: api.rodape ?? undefined,
    photoShape: api.formato_fotos ?? undefined,
  });
}

/* O caminho de volta. A API recusa chaves que não conhece, então só vai o que mudou. */
export function toApiChange(change: Preferences): ApiChange {
  return onlyChosen<ApiChange>({
    tema: change.theme,
    cursor: change.cursor,
    cor_cursor: change.cursorColor,
    efeito_toque: change.touch,
    cor_toque: change.touchColor,
    foco: change.focus,
    cor_foco: change.focusColor,
    fonte: change.font,
    tamanho_texto: change.textSize,
    alto_contraste: change.highContrast,
    foco_reforcado: change.strongFocus,
    rodape: change.footer,
    formato_fotos: change.photoShape,
  });
}

/* As preferências da conta logada. Qualquer falha (rede, 401 sem volta) é { ok: false }. */
export async function fetchPreferences(): Promise<PreferencesResult> {
  try {
    const { data } = await client.GET("/api/preferencias");
    return data ? { ok: true, preferences: toPreferences(data) } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/* Grava só as chaves de `change` e devolve a conta como ficou. */
export async function changePreferences(change: Preferences): Promise<PreferencesResult> {
  try {
    const { data } = await client.PATCH("/api/preferencias", { body: toApiChange(change) });
    return data ? { ok: true, preferences: toPreferences(data) } : { ok: false };
  } catch {
    return { ok: false };
  }
}
