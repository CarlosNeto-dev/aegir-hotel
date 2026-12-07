/* As telas do painel da conta: as quatro de quem é visitante e a de quem entrou. */
export type AccountView =
  | "signIn"
  | "signUp"
  | "forgotPassword"
  | "emailSent"
  | "signedIn";

/*
 * O título do painel em cada tela. O de quem entrou não chega a aparecer: o
 * AccountPanel usa no lugar o "Olá" com o primeiro nome.
 */
export const ACCOUNT_VIEWS: Record<AccountView, { title: string }> = {
  signIn: { title: "Entrar" },
  signUp: { title: "Criar conta" },
  forgotPassword: { title: "Esqueci a senha" },
  emailSent: { title: "Confira seu e‑mail" },
  signedIn: { title: "Olá, hóspede" },
};

/* A linha pequena acima do título, igual em todas as telas. */
export const ACCOUNT_EYEBROW = "Sua conta";
