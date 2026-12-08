import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REQUEST_TIMEOUT_MS, withTimeout } from "./timed-fetch";

/*
 * Um fetch que só responde quando o teste manda, e que rejeita quando o
 * sinal aborta, como o do navegador.
 */
function fakeFetch() {
  let answer = (_response: Response): void => undefined;
  const calls: { signal: AbortSignal }[] = [];
  const fetcher = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
    const signal = init!.signal!;
    calls.push({ signal });
    return new Promise<Response>((resolve, reject) => {
      answer = resolve;
      signal.addEventListener("abort", () => reject(signal.reason));
    });
  });
  vi.stubGlobal("fetch", fetcher);
  return { fetcher, calls, answer: (response: Response) => answer(response) };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("withTimeout", () => {
  it("espera uns 15 s", () => {
    expect(REQUEST_TIMEOUT_MS).toBe(15_000);
  });

  it("um pedido que não responde rejeita no prazo, como a falta de rede", async () => {
    fakeFetch();
    const pending = withTimeout()("http://aegir.test/api/auth/me");
    const outcome = pending.then(
      () => "respondeu",
      (error: unknown) => (error as DOMException).name,
    );

    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1);
    let settled = false;
    void outcome.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(await outcome).toBe("TimeoutError");
  });

  it("uma resposta no prazo passa como veio, e o relógio do prazo para", async () => {
    const api = fakeFetch();
    const pending = withTimeout()("http://aegir.test/api/auth/me", { method: "GET" });

    api.answer(new Response(null, { status: 204 }));

    expect((await pending).status).toBe(204);
    expect(vi.getTimerCount()).toBe(0);
    expect(api.fetcher).toHaveBeenCalledWith("http://aegir.test/api/auth/me", expect.objectContaining({ method: "GET" }));
  });

  it("quem pediu ainda pode cancelar: o sinal de fora também aborta", async () => {
    const api = fakeFetch();
    const outer = new AbortController();
    const request = new Request("http://aegir.test/api/reservas", { signal: outer.signal });
    const pending = withTimeout()(request).catch((error: unknown) => error);

    outer.abort(new DOMException("saiu", "AbortError"));

    expect(api.calls[0].signal.aborted).toBe(true);
    expect(((await pending) as DOMException).name).toBe("AbortError");
  });

  it("lê o fetch da janela na hora do pedido, não na criação", async () => {
    const fetcher = withTimeout(50);
    const api = fakeFetch();
    const pending = fetcher("http://aegir.test/api/auth/me");
    api.answer(new Response("{}", { status: 200 }));

    expect((await pending).status).toBe(200);
  });
});
