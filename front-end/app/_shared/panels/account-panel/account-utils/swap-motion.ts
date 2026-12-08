import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";

/* Um ponto na tela, em px a partir do canto da janela. */
export type Point = { x: number; y: number };

/* Só o canto de uma caixa: basta para medir de onde ela cresce. */
type Box = { left: number; top: number };

/*
 * O jeito de cada parte entrar: a área dos cards e da escolha cresce de
 * leve a partir do botão clicado; a foto da capa pousa (vem um pouco maior
 * e assenta); a foto de perfil cresce de dentro do círculo dela.
 */
export type SwapKind = "view" | "photo" | "face";

const ENTER: Record<SwapKind, { scale: number; ms: number }> = {
  view: { scale: 0.97, ms: 320 },
  photo: { scale: 1.04, ms: 420 },
  face: { scale: 0.92, ms: 320 },
};

/* O velho sai mais rápido do que o novo entra: nunca fica sobrando. */
const LEAVE_MS = 200;
const QUIET_MS = 200;
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

/* Uma foto que não chega em 1,5 s não segura a troca. */
const IMAGE_WAIT_MS = 1500;

/* O centro de um elemento na tela: de onde o novo cresce. */
export function centerOf(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/*
 * O transform-origin de uma caixa para crescer a partir de `at`. Pode cair
 * fora da caixa (a foto de perfil fica acima da escolha): o crescimento
 * então vem daquela direção.
 */
export function originIn(box: Box, at: Point): string {
  return `${Math.round(at.x - box.left)}px ${Math.round(at.y - box.top)}px`;
}

/* Com menos movimento, ou na TV, a troca só esmaece (como as telas da conta). */
export function quietMotion(): boolean {
  return prefersLessMotion() || document.documentElement.hasAttribute("data-tv");
}

/*
 * Uma cópia parada do que o elemento mostra agora (com a opacidade e a
 * escala daquele instante, se ele estava entrando), posta na camada. Sem
 * ids e sem name (um rádio marcado copiado desmarcaria o de verdade, que tem
 * o mesmo name), inerte e fora da leitura de tela.
 */
export function freeze(element: HTMLElement, layer: HTMLElement): HTMLElement {
  const style = getComputedStyle(element);
  const copy = element.cloneNode(true) as HTMLElement;

  copy.removeAttribute("id");
  copy.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  copy.querySelectorAll("[name]").forEach((node) => node.removeAttribute("name"));
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.style.position = "absolute";
  copy.style.inset = "0";
  copy.style.opacity = style.opacity ?? "";
  copy.style.transform = style.transform ?? "";
  copy.style.transformOrigin = style.transformOrigin ?? "";

  layer.append(copy);
  return copy;
}

/*
 * Espera as fotos que aparecem no elemento estarem prontas para desenhar,
 * para o novo nunca entrar vazio. A foto escondida (a da noite, no tema
 * claro) não conta.
 */
export function imagesReady(element: HTMLElement): Promise<void> {
  const images = Array.from(element.querySelectorAll("img")).filter((image) => image.getClientRects().length > 0);
  if (images.length === 0) return Promise.resolve();

  const decoded = Promise.all(images.map((image) => image.decode().catch(() => undefined)));
  const timeout = new Promise((resolve) => setTimeout(resolve, IMAGE_WAIT_MS));
  return Promise.race([decoded, timeout]).then(() => undefined);
}

/* O novo entra: esmaece para dentro e assenta na escala certa. */
export function playEnter(element: HTMLElement, kind: SwapKind, origin: string, quiet: boolean): Animation {
  element.style.removeProperty("opacity");

  if (quiet) return element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: QUIET_MS, easing: "linear" });
  const { scale, ms } = ENTER[kind];
  return element.animate(
    [
      { opacity: 0, transform: `scale(${scale})`, transformOrigin: origin },
      { opacity: 1, transform: "none", transformOrigin: origin },
    ],
    { duration: ms * savedPace(1), easing: EASE_OUT },
  );
}

/*
 * A cópia do velho sai: esmaece da opacidade em que estava (uma troca
 * interrompida continua de onde parou) e, ao fechar a escolha, encolhe de
 * leve para o botão que a abriu. Sai da camada quando termina.
 */
export function playLeave(copy: HTMLElement, origin: string | null, quiet: boolean): Animation {
  const opacity = copy.style.opacity || "1";
  const base = copy.style.transform && copy.style.transform !== "none" ? copy.style.transform : "";
  const end: Keyframe = { opacity: 0 };
  if (origin && !quiet) {
    end.transform = `${base} scale(0.97)`.trim();
    copy.style.transformOrigin = origin;
  }

  const animation = copy.animate([{ opacity }, end], {
    duration: (quiet ? QUIET_MS : LEAVE_MS) * savedPace(1),
    easing: quiet ? "linear" : EASE_OUT,
    fill: "forwards",
  });
  animation.finished.then(() => copy.remove()).catch(() => undefined);
  return animation;
}
