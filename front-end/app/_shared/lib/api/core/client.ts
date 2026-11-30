import createClient from "openapi-fetch";
import type { paths } from "./schema";

/*
 * A única porta do front para a API: as telas chamam este cliente, nunca o
 * fetch direto. As rotas e os formatos vêm do schema.d.ts, gerado do
 * OpenAPI do backend (pnpm api:types), então uma rota que não existe vira
 * erro de tipo. Sem baseUrl: os caminhos do schema já começam com /api, e a
 * página e a API ficam na mesma origem (em dev, pelo rewrite do
 * next.config.ts), por isso os cookies HttpOnly da sessão vão sozinhos.
 */
export const client = createClient<paths>();
