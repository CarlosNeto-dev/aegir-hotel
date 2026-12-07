import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";

/*
 * A troca de tema. O tema novo se espalha como um círculo que nasce do centro
 * do controle clicado e cresce até o canto mais longe da tela (View
 * Transitions: o navegador fotografa a tela antiga e a nova, viva, aparece por
 * um clip-path circle()). Sem a API (uma TV com navegador velho), no Samsung
 * Internet, com menos movimento ou com a aba escondida, a cor troca na hora
 * (só o ícone do controle anima, no CSS dele). Na TV que tem a API, anima
 * igual (decisão do Neto, 2026-12-06).
 *
 * Numa página que é uma foto inteira ([data-theme-cascade], a da suíte), o
 * círculo não teria o que mostrar: a foto é a mesma nos dois temas. Ali cada
 * peça de vidro ([data-theme-piece]) troca de cor por conta própria, uma depois
 * da outra a partir do controle, e uma faixa de luz atravessa cada uma.
 *
 * Enquanto a troca roda, o tema fica travado: switchTheme devolve false, e os
 * controles ([data-theme-control]) ganham aria-disabled até o fim.
 */

export type Theme = "light" | "dark";

export const THEME_KEY = "theme";
export const THEME_CONTROL = "[data-theme-control]";

const REVEAL_MS = 900;
const REVEAL_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

const CASCADE_PAGE = "[data-theme-cascade]";
const THEME_PIECE = "[data-theme-piece]";
// A peça mais longe do controle começa CASCADE_SPREAD_MS depois da mais perto;
// cada uma leva até CASCADE_MS (a cor e a faixa de luz, no _theme-switch.scss).
const CASCADE_SPREAD_MS = 480;
const CASCADE_MS = 900;

/*
 * O Samsung Internet (num motor do Chrome mais antigo) desenha a transição a
 * partir do topo da barra de endereço, não do topo da página: durante o
 * círculo a tela inteira subia e o círculo nascia acima do controle. O CSS não
 * corrige, porque o Chrome desenha certo e um ajuste fixo o estragaria. Lá
 * a cor troca na hora, como no começo do site: esmaecer a página inteira (o
 * plano B antigo) travava o celular por segundos.
 */
const OFFSET_TRANSITIONS = /SamsungBrowser\//;

// O que recebe clique durante a revelação (o Chrome manda todo clique para o <html>).
const WIPE_CONTROL =
  "a[href], button, input, select, textarea, label, summary, [role='button'], [role='tab'], [tabindex]:not([tabindex='-1'])";

type Wipe = { transition: ViewTransition; finish: () => void; animation: Animation | null };

let wipe: Wipe | null = null;
let cascadeTimer = 0;
let busy = false;
const busyListeners = new Set<(busy: boolean) => void>();

/* `saved` diz se foi escolha da pessoa (vai para o localStorage) ou só o sistema mudando. */
type ThemeListener = (theme: Theme, saved: boolean) => void;

const themeListeners = new Set<ThemeListener>();

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

/* O tema salvo, ou null quando a pessoa nunca escolheu (aí vale o do sistema). */
export function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function isThemeBusy() {
  return busy;
}

export function onThemeBusy(listener: (busy: boolean) => void) {
  busyListeners.add(listener);
  return () => {
    busyListeners.delete(listener);
  };
}

/*
 * Quem precisa saber que o tema mudou, venha de onde vier: o ThemeToggle
 * (o ícone) e a conta, que guarda a escolha. Devolve a função que desliga.
 */
export function onThemeChange(listener: ThemeListener): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function setBusy(on: boolean) {
  busy = on;
  document.querySelectorAll(THEME_CONTROL).forEach((control) => {
    if (on) control.setAttribute("aria-disabled", "true");
    else control.removeAttribute("aria-disabled");
  });
  busyListeners.forEach((listener) => listener(on));
}

/* Muda o tema já, sem animação. `save: false` quando é o sistema que mudou. */
export function applyTheme(value: Theme, save = true) {
  document.documentElement.dataset.theme = value;
  if (save) {
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch {
      // Sem armazenamento (modo privado): vale só nesta visita.
    }
  }
  themeListeners.forEach((listener) => listener(value, save));
}

/* De onde o círculo nasce: o centro do controle; sem ele, o centro da tela. */
function revealOrigin(origin?: Element | null) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const box = origin?.getBoundingClientRect();
  const x = box?.width ? box.left + box.width / 2 : width / 2;
  const y = box?.height ? box.top + box.height / 2 : height / 2;
  const cx = Math.min(Math.max(x, 0), width);
  const cy = Math.min(Math.max(y, 0), height);
  // Até o canto mais distante: no fim o círculo cobre a tela inteira.
  const radius = Math.ceil(Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))) + 2;
  return { x: Math.round(cx), y: Math.round(cy), radius };
}

function endCascade() {
  window.clearTimeout(cascadeTimer);
  cascadeTimer = 0;
  document.documentElement.removeAttribute("data-theme-cascade-run");
  document.querySelectorAll("[data-theme-sheen]").forEach((sheen) => sheen.remove());
  document.querySelectorAll<HTMLElement>(THEME_PIECE).forEach((piece) => piece.style.removeProperty("--cascade-delay"));
  setBusy(false);
}

/*
 * Cada peça ganha o seu atraso (a distância até o controle, em proporção) e
 * uma faixa de luz. O tema muda de uma vez; quem anima é o CSS, com as
 * transições ligadas por data-theme-cascade-run antes de as cores mudarem.
 */
function cascade(value: Theme, origin?: Element | null) {
  const root = document.documentElement;
  const pace = savedPace(1);
  const spot = revealOrigin(origin);
  const pieces = Array.from(document.querySelectorAll<HTMLElement>(THEME_PIECE)).filter(
    (piece) => piece.getBoundingClientRect().width > 0,
  );
  const distances = pieces.map((piece) => {
    const box = piece.getBoundingClientRect();
    return Math.hypot(box.left + box.width / 2 - spot.x, box.top + box.height / 2 - spot.y);
  });
  const farthest = Math.max(...distances, 1);

  pieces.forEach((piece, index) => {
    piece.style.setProperty("--cascade-delay", `${Math.round((distances[index] / farthest) * CASCADE_SPREAD_MS * pace)}ms`);
    const sheen = document.createElement("span");
    sheen.setAttribute("data-theme-sheen", "");
    sheen.setAttribute("aria-hidden", "true");
    piece.append(sheen);
  });

  root.setAttribute("data-theme-cascade-run", "");
  setBusy(true);
  // A transição precisa valer antes de as cores mudarem.
  void root.offsetWidth;
  applyTheme(value);
  cascadeTimer = window.setTimeout(endCascade, (CASCADE_SPREAD_MS + CASCADE_MS) * pace + 60);
}

/* O controle que está sob o ponto, pela geometria (testar o ponto logo depois de pular a transição trava o Chrome). */
function controlAt(x: number, y: number) {
  let found: HTMLElement | null = null;
  document.querySelectorAll<HTMLElement>(WIPE_CONTROL).forEach((node) => {
    if ((node as HTMLButtonElement).disabled || node.closest("[inert], [aria-hidden='true']")) return;
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) return;
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
    if (getComputedStyle(node).visibility === "hidden") return;
    // Na ordem do documento, o último que contém o ponto é o mais interno ou o que flutua por cima.
    found = node;
  });
  return found as HTMLElement | null;
}

/*
 * Um clique em outro controle (ou uma rolagem) durante a revelação termina a
 * troca na hora e repassa o clique a ele. Um clique num controle de tema é
 * ignorado: a revelação segue até o fim.
 */
function onWipeClick(event: MouseEvent) {
  if (!wipe || event.target !== document.documentElement) return;
  event.preventDefault();
  event.stopPropagation();
  const control = controlAt(event.clientX, event.clientY);
  if (control?.closest(THEME_CONTROL)) return;
  settleTheme();
  control?.click();
}

function onWipeInterrupt() {
  if (wipe) settleTheme();
}

function listenWipe(on: boolean) {
  if (on) {
    window.addEventListener("click", onWipeClick, true);
    window.addEventListener("wheel", onWipeInterrupt, { capture: true, passive: true });
    window.addEventListener("touchstart", onWipeInterrupt, { capture: true, passive: true });
  } else {
    window.removeEventListener("click", onWipeClick, true);
    window.removeEventListener("wheel", onWipeInterrupt, true);
    window.removeEventListener("touchstart", onWipeInterrupt, true);
  }
}

function circleReveal(value: Theme, origin?: Element | null) {
  const root = document.documentElement;
  let done = false;
  const update = () => {
    if (done) return;
    done = true;
    applyTheme(value);
  };

  const spot = revealOrigin(origin);
  const at = ` at ${spot.x}px ${spot.y}px)`;
  root.style.setProperty("--reveal-x", `${spot.x}px`);
  root.style.setProperty("--reveal-y", `${spot.y}px`);
  root.setAttribute("data-theme-wipe", "");
  setBusy(true);

  let transition: ViewTransition;
  try {
    transition = document.startViewTransition(update);
  } catch {
    root.removeAttribute("data-theme-wipe");
    update();
    setBusy(false);
    return;
  }

  const current: Wipe = { transition, finish: update, animation: null };
  wipe = current;
  listenWipe(true);

  transition.ready
    .then(() => {
      if (wipe !== current) return;
      current.animation = root.animate(
        { clipPath: [`circle(0px${at}`, `circle(${spot.radius}px${at}`] },
        {
          duration: REVEAL_MS * savedPace(1),
          easing: REVEAL_EASE,
          fill: "forwards",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {});

  transition.finished
    .catch(() => {})
    .then(() => {
      update();
      if (wipe === current) {
        wipe = null;
        listenWipe(false);
        root.removeAttribute("data-theme-wipe");
      }
      // A trava só cai quando esta revelação acabou de verdade.
      if (!wipe && !cascadeTimer) setBusy(false);
    });
}

/* O Samsung Internet, que desenha a transição deslocada (OFFSET_TRANSITIONS). */
function drawsTransitionsOffset(): boolean {
  return OFFSET_TRANSITIONS.test(navigator.userAgent);
}

/* Termina na hora a troca que estiver no ar (o círculo ou a cascata). */
export function settleTheme() {
  if (wipe) {
    const running = wipe;
    wipe = null;
    listenWipe(false);
    running.finish();
    // Desfeita antes de pular: viva, a animação se prenderia à tela nova da próxima revelação.
    running.animation?.cancel();
    try {
      running.transition.skipTransition();
    } catch {
      // Já tinha acabado.
    }
    document.documentElement.removeAttribute("data-theme-wipe");
  }
  if (cascadeTimer) endCascade();
}

/*
 * Troca o tema a partir de um controle (o círculo nasce do centro dele).
 * Devolve false quando ignorou o pedido: outra troca ainda está no ar.
 */
export function switchTheme(next: Theme, origin?: Element | null): boolean {
  if (busy) return false;
  if (next === currentTheme()) {
    applyTheme(next);
    return true;
  }
  const instant = prefersLessMotion() || document.hidden || drawsTransitionsOffset();
  if (instant) applyTheme(next);
  else if (document.querySelector(CASCADE_PAGE)) cascade(next, origin);
  else if (typeof document.startViewTransition === "function") circleReveal(next, origin);
  else applyTheme(next);
  return true;
}
