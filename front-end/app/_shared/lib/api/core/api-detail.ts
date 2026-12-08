/*
 * A frase da API, quando ela mandou uma no `detail` em texto; senão a da
 * tela. Um 422 traz uma lista no `detail`, e uma resposta sem corpo nem
 * isso: os dois caem na frase da tela, nunca em "[object Object]".
 */
export function apiDetail(error: unknown, fallback: string): string {
  const detail = (error as { detail?: unknown } | null | undefined)?.detail;
  return typeof detail === "string" ? detail : fallback;
}
