import createClient from "openapi-fetch";
import { describe, expect, it, vi } from "vitest";
import type { paths } from "./schema";
import { createRefreshMiddleware, notifySessionExpired, onSessionExpired } from "./session-refresh";

const BASE = "http://localhost";
const REFRESH_URL = `${BASE}/api/auth/refresh`;
const ME = { usuario: { nome: "Ana" }, emitida_em: "", expira_em: "" };

type Route = (request: Request) => Response | Promise<Response>;

/*
 * Um cliente só do teste: baseUrl absoluta (o Request do Node não aceita
 * caminho relativo) e um fetch falso que responde por URL, guardando a lista
 * de pedidos para contar quantos refresh saíram. Como o fetch do navegador,
 * ele recusa ser chamado como método de outro objeto ("Illegal invocation").
 */
function setup(routes: Record<string, Route[]>) {
  const calls: Request[] = [];
  const fetch = vi.fn(async function (
    this: unknown,
    input: RequestInfo | URL,
    init?: RequestInit,
  ) {
    if (this !== undefined && this !== globalThis) {
      throw new TypeError("Illegal invocation");
    }
    const request = new Request(input, init);
    calls.push(request);
    const queue = routes[request.url];
    const route = queue?.length && queue.length > 1 ? queue.shift() : queue?.[0];
    if (!route) throw new Error(`rota sem resposta: ${request.url}`);
    return route(request);
  });
  const onExpired = vi.fn();
  const client = createClient<paths>({ baseUrl: BASE, fetch });
  client.use(createRefreshMiddleware(onExpired));
  const refreshCount = () => calls.filter((call) => call.url === REFRESH_URL).length;
  return { client, calls, onExpired, refreshCount };
}

const status = (code: number): Route => () => new Response(null, { status: code });
const json = (body: unknown): Route => () =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

describe("createRefreshMiddleware", () => {
  it("renova a sessão num 401 e repete o pedido", async () => {
    const { client, refreshCount, onExpired } = setup({
      [`${BASE}/api/auth/me`]: [status(401), json(ME)],
      [REFRESH_URL]: [status(204)],
    });

    const { data, response } = await client.GET("/api/auth/me");

    expect(response.status).toBe(200);
    expect(data?.usuario.nome).toBe("Ana");
    expect(refreshCount()).toBe(1);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it("faz uma única renovação para vários 401 ao mesmo tempo", async () => {
    const { client, refreshCount } = setup({
      [`${BASE}/api/auth/me`]: [status(401), status(401), status(401), json(ME)],
      [REFRESH_URL]: [status(204)],
    });

    const results = await Promise.all([
      client.GET("/api/auth/me"),
      client.GET("/api/auth/me"),
      client.GET("/api/auth/me"),
    ]);

    expect(results.map((result) => result.response.status)).toEqual([200, 200, 200]);
    expect(refreshCount()).toBe(1);
  });

  it("repete um POST com o mesmo corpo", async () => {
    const { client, calls } = setup({
      [`${BASE}/api/auth/register`]: [status(401), status(201)],
      [REFRESH_URL]: [status(204)],
    });
    const body = { nome: "Ana", email: "ana@example.com", senha: "segredo" };

    const { response } = await client.POST("/api/auth/register", { body });

    const sent = calls.filter((call) => call.url.endsWith("/api/auth/register"));
    expect(response.status).toBe(201);
    expect(sent).toHaveLength(2);
    expect(await sent[1].json()).toEqual(body);
  });

  it("encerra a sessão quando o refresh também responde 401", async () => {
    const { client, onExpired } = setup({
      [`${BASE}/api/auth/me`]: [status(401)],
      [REFRESH_URL]: [status(401)],
    });

    const { data, response } = await client.GET("/api/auth/me");

    expect(response.status).toBe(401);
    expect(data).toBeUndefined();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("não encerra a sessão quando o refresh falha por outro motivo", async () => {
    const { client, onExpired } = setup({
      [`${BASE}/api/auth/me`]: [status(401)],
      [REFRESH_URL]: [status(503)],
    });

    const { response } = await client.GET("/api/auth/me");

    expect(response.status).toBe(401);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it("não renova num 401 do login (senha errada)", async () => {
    const { client, refreshCount } = setup({
      [`${BASE}/api/auth/login`]: [() => new Response(JSON.stringify({ detail: "x" }), { status: 401 })],
    });

    const { response } = await client.POST("/api/auth/login", {
      body: { email: "ana@example.com", senha: "errada" },
    });

    expect(response.status).toBe(401);
    expect(refreshCount()).toBe(0);
  });

  it("não renova de novo quando o pedido repetido volta 401", async () => {
    const { client, refreshCount } = setup({
      [`${BASE}/api/auth/me`]: [status(401), status(401)],
      [REFRESH_URL]: [status(204)],
    });

    const { response } = await client.GET("/api/auth/me");

    expect(response.status).toBe(401);
    expect(refreshCount()).toBe(1);
  });
});

describe("onSessionExpired", () => {
  it("avisa quem assinou e para de avisar depois de cancelar", () => {
    const listener = vi.fn();
    const stop = onSessionExpired(listener);

    notifySessionExpired();
    stop();
    notifySessionExpired();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
