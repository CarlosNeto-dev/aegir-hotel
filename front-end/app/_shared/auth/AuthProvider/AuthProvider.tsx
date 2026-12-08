"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onSessionExpired } from "@/app/_shared/lib/api/core/session-refresh";
import {
  changeName as requestNameChange,
  fetchSessionUser,
  login,
  logout,
  refreshSession,
  type FieldErrors,
} from "@/app/_shared/lib/api/endpoints/auth";
import { hasSessionHint, setSessionHint, toGuest, type Guest } from "../auth-utils";

/*
 * "loading" enquanto a primeira pergunta à API ("quem está logado?") não
 * volta. Quem desenha visitante ou logado espera "ready", para o header não
 * piscar de um estado para o outro na abertura.
 */
type AuthStatus = "loading" | "ready";

/*
 * Por que o login falhou: a frase e se foi a combinação de e-mail e senha
 * (a tela marca os dois campos).
 */
export type SignInFailure = { message: string; credentials: boolean };

/*
 * Por que a troca de nome falhou: os erros já no campo (ou no formulário) e
 * se foi a sessão que acabou (401), que não é culpa do campo.
 */
export type NameChangeFailure = { sessionEnded: boolean; errors: FieldErrors };

/*
 * signIn e changeName devolvem a falha para a tela mostrar, ou null quando
 * deu certo. Assim a tela não precisa conhecer status HTTP. sessionEndings
 * conta quantas vezes a sessão de alguém logado terminou sozinha (o refresh
 * foi recusado); o painel da conta observa esse número para abrir o Entrar.
 */
type AuthContextValue = {
  guest: Guest | null;
  status: AuthStatus;
  sessionEndings: number;
  signIn: (email: string, password: string) => Promise<SignInFailure | null>;
  signOut: () => Promise<void>;
  changeName: (name: string) => Promise<NameChangeFailure | null>;
  syncSession: () => Promise<void>;
  forgetSession: () => void;
};

const SESSION_LOST = "Não foi possível abrir a sua sessão. Tente de novo.";

const AuthContext = createContext<AuthContextValue | null>(null);

/*
 * A sessão do site inteiro. Os cookies HttpOnly guardam o login, e o
 * JavaScript não consegue lê-los: por isso, ao abrir o site, a única forma de
 * saber quem está logado é perguntar à API (GET /api/auth/me). Quem nunca
 * entrou neste navegador (sem a marca da sessão) é visitante sem perguntar.
 *
 * Um visitante também recebe 401 no /me ao abrir o site; por isso a sessão
 * só conta como encerrada quando havia alguém logado (guestRef, lido pelo
 * aviso de sessão vencida, que é assinado uma vez só). Quem pediu para sair
 * não deve ver "Sua sessão terminou" se o logout precisar renovar a sessão e
 * ela já tiver acabado: o signOut limpa o guestRef antes de chamar a API.
 */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [guest, setGuest] = useState<Guest | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [sessionEndings, setSessionEndings] = useState(0);
  const guestRef = useRef<Guest | null>(null);

  useEffect(() => {
    guestRef.current = guest;
  }, [guest]);

  useEffect(
    () =>
      onSessionExpired(() => {
        setSessionHint(false);
        if (!guestRef.current) return;
        guestRef.current = null;
        setGuest(null);
        setSessionEndings((count) => count + 1);
      }),
    [],
  );

  useEffect(() => {
    let active = true;

    if (!hasSessionHint()) {
      setStatus("ready");
      return;
    }

    /*
     * A marca só sai quando a API diz que a sessão acabou: o refresh recusado
     * avisa o onSessionExpired, que a apaga. Um 401 do /me sozinho não basta
     * (o refresh pode ter falhado por rede), e uma API que não respondeu não
     * diz nada sobre a sessão. Nos dois casos a pessoa vê o site como
     * visitante agora, sem travar, e a próxima visita pergunta de novo.
     */
    fetchSessionUser()
      .catch(() => null)
      .then((user) => {
        if (!active) return;
        setGuest(user ? toGuest(user) : null);
        setStatus("ready");
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);
    if (!result.ok) return { message: result.message, credentials: result.credentials };

    const user = await fetchSessionUser().catch(() => null);
    if (!user) return { message: SESSION_LOST, credentials: false };

    setSessionHint(true);
    setGuest(toGuest(user));
    return null;
  }, []);

  /* Mesmo que o logout falhe, a tela volta para visitante: ninguém fica preso logado. */
  const signOut = useCallback(async () => {
    guestRef.current = null;
    setSessionHint(false);
    try {
      await logout();
    } catch {
      // Sem rede, a sessão expira sozinha no servidor.
    } finally {
      setGuest(null);
    }
  }, []);

  /*
   * O nome novo vale na hora em todo o site (header, painel, página), com o
   * usuário que o PATCH devolveu: nada de recarregar nem de perguntar ao /me
   * de novo. Se a sessão acabou no caminho, quem limpa o guest é o aviso de
   * sessão vencida (onSessionExpired), como em qualquer outra chamada.
   */
  const changeName = useCallback(async (name: string) => {
    const result = await requestNameChange(name);
    if (!result.ok) return { sessionEnded: result.sessionEnded, errors: result.errors };

    setGuest(toGuest(result.user));
    return null;
  }, []);

  /*
   * Depois de o e-mail mudar por fora (o link de /confirmar-email), o /me
   * ainda diria o antigo: ele lê a sessão dos cookies. O refresh emite a
   * sessão de novo com os dados atuais, e o /me relido vale no site todo.
   * Sem a marca da sessão neste aparelho, não há o que atualizar. Com a API
   * fora do ar, fica o que já estava na tela.
   */
  const syncSession = useCallback(async () => {
    if (!hasSessionHint()) return;

    await refreshSession();
    const user = await fetchSessionUser().catch(() => null);
    if (user) setGuest(toGuest(user));
  }, []);

  /*
   * A conta foi excluída (/dados-da-conta): a API já apagou os cookies, então
   * não há logout a pedir. O site vira visitante na hora, sem o aviso de
   * "Sua sessão terminou", porque foi a própria pessoa que encerrou.
   */
  const forgetSession = useCallback(() => {
    guestRef.current = null;
    setSessionHint(false);
    setGuest(null);
  }, []);

  const value = useMemo(
    () => ({ guest, status, sessionEndings, signIn, signOut, changeName, syncSession, forgetSession }),
    [guest, status, sessionEndings, signIn, signOut, changeName, syncSession, forgetSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/*
 * A sessão para qualquer componente. Fora do AuthProvider é erro de
 * montagem, então falha alto em vez de devolver um visitante falso.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa estar dentro do AuthProvider");
  }
  return context;
}
