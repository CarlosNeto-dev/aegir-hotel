import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";

/*
 * O retorno de um formulário da conta, em quatro fases: em repouso, esperando
 * a API, deu certo, ou recusado (campos ou servidor).
 */
export type FeedbackPhase = "idle" | "busy" | "success" | "error";

/* O que o botão e a linha de status dizem em cada formulário. */
export const FEEDBACK = {
  signIn: { busy: "Entrando…", success: "Pronto, você entrou." },
  signUp: { busy: "Criando conta…", success: "Conta criada." },
  forgotPassword: { busy: "Enviando link…", success: "Link enviado para seu e-mail." },
  fix: "Atenção: confira os campos marcados.",
} as const;

/*
 * Os tempos do protótipo, em ms, no ritmo das Animações dos Ajustes: a luz da
 * borda só acende depois de LIGHT_DELAY (uma resposta rápida não pisca); o
 * check se desenha em CHECK e fica HOLD antes de a tela mudar.
 */
const LIGHT_DELAY = 150;
const CHECK = 360;
const HOLD = 600;
const LESS_MOTION_FADE = 150;

/* Fora do navegador (testes sem matchMedia), conta como movimento normal. */
export function lessMotion(): boolean {
  return typeof window.matchMedia === "function" && prefersLessMotion();
}

/* Um tempo do protótipo no ritmo que a pessoa escolheu nos Ajustes. */
export function paced(ms: number): number {
  return Math.round(ms * savedPace(1));
}

/* Quanto esperar a API antes de acender a luz da borda. */
export function lightDelay(): number {
  return paced(LIGHT_DELAY);
}

/* Quanto o "deu certo" fica na tela antes da próxima: o check e a pausa. */
export function successDelay(): number {
  return (lessMotion() ? LESS_MOTION_FADE : paced(CHECK)) + paced(HOLD);
}
