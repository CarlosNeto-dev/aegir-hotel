import { savedPace } from "@/app/_shared/lib/motion";
import type { AccountView } from "./account-views";

/*
 * Como uma tela da conta dá lugar à outra: a luz na cal (a mesma troca das
 * fotos da suíte) varre o painel inteiro, da esquerda para a direita ao ir
 * adiante e da direita para a esquerda ao voltar; ou o painel só esmaece.
 */
export type TurnKind = "forward" | "back" | "fade";

/* Uma cópia do painel e onde cada parte rolada dele estava (a cópia nasce no topo). */
export type PanelSnapshot = {
  copy: HTMLElement;
  scrolled: readonly (readonly [index: number, top: number])[];
};

/*
 * A ordem das telas: Entrar é a primeira; Criar conta e Esqueci a senha vêm
 * depois dela; E-mail enviado vem depois de Esqueci a senha. A tela de quem
 * já entrou fica fora da ordem: chegar ou sair dela só esmaece.
 */
const PAGE: Record<AccountView, number | null> = {
  signIn: 0,
  signUp: 1,
  forgotPassword: 1,
  emailSent: 2,
  signedIn: null,
};

/* A luz leva 700 ms (no ritmo das Animações dos Ajustes); o esmaecer, 250 ms. */
const WIPE_MS = 700;
const FADE_MS = 250;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/*
 * O que ainda se vê da cópia do painel velho: tudo de um lado da faixa
 * inclinada. A faixa anda de uma borda à outra (passa 14% do fim, para a
 * inclinação sair inteira) e a cópia some atrás dela, mostrando o painel
 * novo, que já está no lugar por baixo.
 */
const WIPE: Record<"forward" | "back", Keyframe[]> = {
  forward: [
    { clipPath: "polygon(0 0, 114% 0, 114% 100%, -14% 100%)" },
    { clipPath: "polygon(114% 0, 114% 0, 114% 100%, 100% 100%)" },
  ],
  back: [
    { clipPath: "polygon(100% 0, -14% 0, -14% 100%, 114% 100%)" },
    { clipPath: "polygon(-14% 0, -14% 0, -14% 100%, 0 100%)" },
  ],
};

/*
 * Ir adiante varre para a direita; voltar, para a esquerda. Com menos
 * movimento (ou na TV), e de ou para a tela de quem entrou, só esmaece.
 */
export function turnKind(from: AccountView, to: AccountView, lessMotion: boolean): TurnKind {
  const start = PAGE[from];
  const end = PAGE[to];
  if (lessMotion || start === null || end === null || start === end) return "fade";
  return end > start ? "forward" : "back";
}

/*
 * Uma cópia parada do painel de agora (título, corpo e botões), com o que já
 * foi digitado, para ficar por cima do novo enquanto a luz passa. Sem ids e
 * sem papel de diálogo, para não repetir os do painel de verdade, e inerte:
 * ninguém clica nem lê a cópia. Sem sombra também: a do painel de verdade já
 * está embaixo, e a da cópia passaria da borda do painel.
 */
export function snapshotPanel(panel: HTMLElement): PanelSnapshot {
  const copy = panel.cloneNode(true) as HTMLElement;
  const typed = panel.querySelectorAll<HTMLInputElement>("input");
  copy.querySelectorAll<HTMLInputElement>("input").forEach((input, index) => {
    input.value = typed[index]?.value ?? "";
  });
  for (const name of ["id", "role", "aria-modal", "aria-labelledby", "aria-describedby"]) {
    copy.removeAttribute(name);
  }
  copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.style.pointerEvents = "none";
  copy.style.boxShadow = "none";

  const scrolled: [number, number][] = [];
  panel.querySelectorAll("*").forEach((node, index) => {
    if (node.scrollTop > 0) scrolled.push([index, node.scrollTop]);
  });
  return { copy, scrolled };
}

/*
 * Põe a cópia do painel velho por cima do novo, no mesmo lugar, e a faz
 * sumir: pela faixa de luz, ou esmaecendo. O painel novo não muda de
 * tamanho nem de lugar durante a troca. A cópia entra logo acima do painel,
 * ABAIXO de uma cópia que ainda esteja saindo: trocando de tela rápido, cada
 * troca termina a sua passada e nada pula. Devolve a função que termina a
 * troca na hora; onDone avisa quando ela acabou (sozinha ou não).
 */
export function playTurn(
  panel: HTMLElement,
  snapshot: PanelSnapshot,
  kind: TurnKind,
  onDone?: () => void,
): () => void {
  const { copy, scrolled } = snapshot;
  if (typeof copy.animate !== "function") return () => undefined;

  panel.after(copy);
  const nodes = copy.querySelectorAll("*");
  scrolled.forEach(([index, top]) => {
    const node = nodes[index];
    if (node) node.scrollTop = top;
  });

  const animation =
    kind === "fade"
      ? copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "linear", fill: "forwards" })
      : copy.animate(WIPE[kind], { duration: WIPE_MS * savedPace(1), easing: EASE, fill: "forwards" });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    animation.cancel();
    copy.remove();
    onDone?.();
  };
  animation.finished.then(finish).catch(() => undefined);
  return finish;
}
