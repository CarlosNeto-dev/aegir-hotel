/*
 * O token dos links que a API manda por e-mail ou pelo QR code (recuperar a
 * senha, confirmar o e-mail novo, pagar com PIX). O token é a credencial da
 * página, então ele sai do endereço assim que é lido.
 */

/*
 * O token vem no fragmento (#token=…), que o navegador nunca manda ao
 * servidor nem aos logs. Um fragmento sem token vira null.
 */
export function readLinkToken(hash: string): string | null {
  const fragment = hash.startsWith("#") ? hash.slice(1) : hash;
  return new URLSearchParams(fragment).get("token") || null;
}

/*
 * Onde o token fica depois de sair do endereço. sessionStorage vale só para
 * esta aba e some quando ela fecha: um F5 ou o voltar do histórico chegam
 * sem o token no endereço e a página ainda funciona, sem o token ir parar em
 * outra aba nem sobreviver à aba. O navegador pode bloquear o storage (modo
 * privado, cookies desligados): aí ele só não guarda, e o reload volta a
 * dizer que o link está incompleto, como seria sem ele.
 */
export function storeLinkToken(key: string, token: string): void {
  try {
    window.sessionStorage.setItem(key, token);
  } catch {
    /* Sem storage: o token vive só na memória da página. */
  }
}

/* O token guardado nesta aba, ou null. */
export function storedLinkToken(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key) || null;
  } catch {
    return null;
  }
}

/* O token já foi usado (a senha trocou, o e-mail mudou): um reload não o reaproveita. */
export function forgetLinkToken(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    /* Sem storage, não há o que apagar. */
  }
}
