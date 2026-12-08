import type { Middleware } from "openapi-fetch";

/*
 * O que a renovação deu:
 * - "renewed": a API trocou os cookies, então vale repetir o pedido;
 * - "expired": o refresh também foi recusado (401), então a sessão acabou;
 * - "failed": sem rede ou erro do servidor, então não dá para concluir nada.
 */
type RefreshResult = "renewed" | "expired" | "failed";

type SessionListener = () => void;

const REFRESH_PATH = "/api/auth/refresh";

/*
 * Um 401 destas rotas não é sessão vencida. No login é senha errada, e no
 * próprio refresh renovar de novo entraria em laço.
 */
const NO_REFRESH_PATHS: ReadonlySet<string> = new Set([
  "/api/auth/login",
  REFRESH_PATH,
]);

const listeners = new Set<SessionListener>();

/*
 * Avisa quem quiser saber que a sessão terminou, sem que esta camada conheça
 * React. O AuthProvider assina aqui. Devolve a função que cancela a assinatura.
 */
export function onSessionExpired(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/* Chama todos os assinantes de onSessionExpired. */
export function notifySessionExpired(): void {
  listeners.forEach((listener) => listener());
}

/*
 * O middleware do client que renova a sessão. O access token dura poucos
 * minutos; quando ele vence, a API responde 401. Então:
 * 1. pede um POST /api/auth/refresh, que troca os cookies HttpOnly (o
 *    JavaScript nunca vê token nenhum);
 * 2. se deu certo, repete o pedido original e devolve essa nova resposta.
 *
 * Vários 401 ao mesmo tempo dividem uma única renovação (a mesma promise).
 * A cópia do pedido é feita no onRequest, porque depois do fetch o corpo de
 * um POST já foi lido e não dá mais para copiar. O retry e o refresh usam o
 * fetch puro (options.fetch), que não passa de novo por aqui.
 */
export function createRefreshMiddleware(
  onExpired: SessionListener = notifySessionExpired,
): Middleware {
  const pending = new Map<string, Request>();
  let refreshing: Promise<RefreshResult> | null = null;

  function refreshOnce(fetcher: typeof fetch, url: string): Promise<RefreshResult> {
    refreshing ??= fetcher(url, { method: "POST", credentials: "same-origin" })
      .then(
        (response): RefreshResult => {
          if (response.ok) return "renewed";
          return response.status === 401 ? "expired" : "failed";
        },
        (): RefreshResult => "failed",
      )
      .then((result) => {
        if (result === "expired") onExpired();
        return result;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  return {
    onRequest({ request, id }) {
      pending.set(id, request.clone());
    },

    async onResponse({ response, schemaPath, options, id }) {
      const original = pending.get(id);
      pending.delete(id);

      if (response.status !== 401) return undefined;
      if (NO_REFRESH_PATHS.has(schemaPath) || !original) return undefined;

      // Tirado do objeto antes de chamar: options.fetch(...) chamaria o fetch
      // com this = options, e o navegador recusa ("Illegal invocation").
      const fetcher = options.fetch;
      const result = await refreshOnce(fetcher, `${options.baseUrl}${REFRESH_PATH}`);
      return result === "renewed" ? fetcher(original) : undefined;
    },

    onError({ id }) {
      pending.delete(id);
    },
  };
}
