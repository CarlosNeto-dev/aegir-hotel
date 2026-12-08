import createClient from "openapi-fetch";
import type { paths } from "./schema";
import { createRefreshMiddleware } from "./session-refresh";
import { withTimeout } from "./timed-fetch";

/*
 * A única porta do front para a API: as telas chamam este cliente, nunca o
 * fetch direto. As rotas e os formatos vêm do schema.d.ts, gerado do
 * OpenAPI do backend (pnpm api:types), então uma rota que não existe vira
 * erro de tipo. Sem baseUrl: os caminhos do schema já começam com /api, e a
 * página e a API ficam na mesma origem (em dev, pelo rewrite do
 * next.config.ts), por isso os cookies HttpOnly da sessão vão sozinhos.
 *
 * O fetch tem prazo (timed-fetch.ts): um pedido que não responde vira o
 * mesmo erro da falta de rede, em vez de deixar a tela esperando. A
 * renovação da sessão usa este mesmo fetch (options.fetch), com o prazo.
 */
export const client = createClient<paths>({ fetch: withTimeout() });

/*
 * Todo 401 passa pela renovação da sessão antes de chegar à tela (veja
 * session-refresh.ts). Assim nenhuma tela precisa tratar token vencido.
 */
client.use(createRefreshMiddleware());
