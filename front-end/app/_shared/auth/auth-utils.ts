import type { SessionUser } from "@/app/_shared/lib/api/endpoints/auth";

/*
 * A pessoa logada no formato da tela (nomes em inglês, como o resto do
 * código). Vem sempre da API, por toGuest(): não existe mais hóspede de
 * demonstração. createdAt é o instante do cadastro (ISO), que a página
 * Dados da conta mostra como "Hóspede desde"; já vem no /me, sem outra
 * chamada.
 */
export type Guest = {
  name: string;
  email: string;
  createdAt: string;
};

/*
 * A fronteira entre a API e a tela: se a API renomear um campo, só esta
 * função muda, e os componentes continuam lendo guest.name.
 */
export function toGuest(user: SessionUser): Guest {
  return { name: user.nome, email: user.email, createdAt: user.criado_em };
}

/*
 * Uma marca, sem segredo nenhum, de que este navegador entrou na conta. Os
 * cookies da sessão são HttpOnly e o JavaScript não os vê; sem a marca, o
 * site perguntava à API "quem está logado?" em toda visita, e o visitante
 * via dois 401 vermelhos no console (o /me e o refresh). Com a marca, só
 * pergunta quem já entrou. A API continua sendo quem decide: a marca só
 * evita a pergunta inútil.
 */
const SESSION_HINT_KEY = "session";

/*
 * Este navegador já entrou na conta? Sem armazenamento (modo privado antigo)
 * a resposta é sim, para o site perguntar à API sempre, como antes da marca.
 */
export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return true;
  }
}

/*
 * Liga a marca ao entrar (ou ao confirmar a sessão) e desliga ao sair. Sem
 * armazenamento não há o que gravar: hasSessionHint() já pergunta sempre.
 */
export function setSessionHint(on: boolean): void {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, "1");
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {}
}

/* As iniciais dos dois primeiros nomes, para o avatar de quem não escolheu foto. */
export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

/* Só o primeiro nome, para a saudação ficar curta. */
export function firstName(name: string): string {
  return name.split(" ")[0];
}
