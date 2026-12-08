/*
 * Quanto um pedido à API pode esperar. O fetch do navegador não tem prazo:
 * um servidor que aceita a conexão e não responde deixaria o botão
 * "Enviando…" (ou o carregamento da página) parado para sempre. 15 s cobre
 * uma rede de celular ruim sem prender a tela.
 */
export const REQUEST_TIMEOUT_MS = 15_000;

/*
 * O fetch do client com prazo. Passado o prazo, o pedido é abortado e a
 * promessa rejeita (TimeoutError): cai no mesmo catch da falta de rede, que
 * todo endpoint já trata. O sinal de quem pediu continua valendo. O fetch
 * da janela é lido a cada pedido, não na criação, para os testes poderem
 * trocá-lo. O prazo vale até chegarem os cabeçalhos da resposta.
 */
export function withTimeout(ms: number = REQUEST_TIMEOUT_MS): typeof fetch {
  return (input, init) => {
    const controller = new AbortController();
    const outer = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const forward = () => controller.abort(outer?.reason);

    if (outer?.aborted) forward();
    else outer?.addEventListener("abort", forward, { once: true });

    const timer = setTimeout(
      () => controller.abort(new DOMException("A API não respondeu a tempo.", "TimeoutError")),
      ms,
    );

    return globalThis.fetch(input, { ...init, signal: controller.signal }).finally(() => {
      clearTimeout(timer);
      outer?.removeEventListener("abort", forward);
    });
  };
}
