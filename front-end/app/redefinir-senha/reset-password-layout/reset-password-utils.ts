/*
 * O token do link de recuperação vem no fragmento (#token=…), que o navegador
 * nunca manda ao servidor nem aos logs. Um fragmento sem token vira null.
 */
export function readRecoveryToken(hash: string): string | null {
  const fragment = hash.startsWith("#") ? hash.slice(1) : hash;
  return new URLSearchParams(fragment).get("token") || null;
}
