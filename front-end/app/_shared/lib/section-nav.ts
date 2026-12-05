import type Lenis from "lenis";
import { LOADER_DONE } from "../overlays/SiteLoader/site-loader-script";
import { ScrollTrigger } from "./gsap";
import { prefersLessMotion } from "./motion";

type Anchor = () => number;

/*
 * A cortina cobre a tela, chama jump() coberta e avisa done() no fim. Numa
 * troca de página vem também hold: a cortina fica fechada até ele resolver
 * (a página nova pronta), senão ela abriria sobre uma tela ainda vazia.
 */
type Curtain = (label: string, jump: () => void, done: () => void, hold?: Promise<void>) => void;

export const JUMP_EVENT = "aegir:jump";

const FAR_SCREENS = 1.5;

/* Redes de segurança da cortina: o salto sai até 800 ms e a navegação se solta até 2,4 s, mesmo que a cortina falhe. */
const JUMP_GUARD_MS = 800;
const DONE_GUARD_MS = 2400;

/* Numa troca de página, a cortina espera a página nova no máximo 8 s (o mesmo teto da tela de carregamento). */
const READY_GUARD_MS = 8000;

/* A landing está pronta quando o catálogo chegou (com dados ou erro): é a mesma marca que a tela de carregamento espera. */
const LANDING_READY = '[data-catalog="ready"]';
const READY_POLL_MS = 100;

const anchors = new Map<string, Anchor>();
let lenis: Lenis | null = null;
let curtain: Curtain | null = null;
let moving = false;
let hashLocked = false;
let scrollHeld = false;

export function lockHash(locked: boolean) {
  hashLocked = locked;
}

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

/*
 * Um diálogo fora dos painéis (o visualizador da suíte) segura a página:
 * Lenis para e o <html> não rola. Os painéis laterais fazem o mesmo pelo
 * PanelProvider; o SmoothScrollProvider pergunta isHeld() para não soltar
 * o Lenis enquanto o diálogo está aberto.
 */
export function holdScroll(on: boolean) {
  scrollHeld = on;
  document.documentElement.style.overflow = on ? "hidden" : "";
  if (on) lenis?.stop();
  else lenis?.start();
}

export function isHeld() {
  return scrollHeld;
}

export function setCurtain(next: Curtain) {
  curtain = next;
  return () => {
    if (curtain === next) curtain = null;
  };
}

export function setAnchor(id: string, anchor: Anchor) {
  anchors.set(id, anchor);
  return () => {
    if (anchors.get(id) === anchor) anchors.delete(id);
  };
}

export function setHash(id: string) {
  if (hashLocked || window.location.hash === `#${id}`) {
    return;
  }
  window.history.replaceState(window.history.state, "", `#${id}`);
}

/*
 * O topo de cada seção, na página, só muda quando a página muda de tamanho.
 * Guardado, ele não é medido a cada quadro da rolagem: medir depois de uma
 * cena escrever estilos (a Ilha, a Abertura) força o navegador a refazer o
 * layout no meio do quadro, e a rolagem engasga.
 */
const measuredTops = new Map<string, number>();
let watchingLayout = false;

function forgetTops() {
  measuredTops.clear();
}

function watchLayout() {
  if (watchingLayout || typeof ResizeObserver === "undefined") return;
  watchingLayout = true;
  // Uma seção que cresce ou encolhe muda a altura do <body>.
  new ResizeObserver(forgetTops).observe(document.body);
  window.addEventListener("resize", forgetTops);
}

export function anchorTop(id: string) {
  const anchor = anchors.get(id);
  if (anchor) return anchor();

  const saved = measuredTops.get(id);
  if (saved !== undefined) return saved;

  const element = document.getElementById(id);
  if (!element) return null;

  const box = (element.closest(".pin-spacer") ?? element).getBoundingClientRect();
  const top = box.top + window.scrollY;
  watchLayout();
  measuredTops.set(id, top);
  return top;
}

export function scrollToY(y: number) {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { duration: 1.1, force: true });
    return;
  }
  window.scrollTo({ top: y, behavior: prefersLessMotion() ? "auto" : "smooth" });
}

export function jumpTo(y: number) {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { immediate: true, force: true });
  } else window.scrollTo({ top: y, behavior: "instant" });

  ScrollTrigger.update();
  ScrollTrigger.getAll().forEach((trigger) => trigger.getTween()?.progress(1));
  window.dispatchEvent(new Event(JUMP_EVENT));
}

/*
 * Põe a página em y neste quadro, sem a rolagem suave e sem acertar as
 * cenas. Para quem move a página quadro a quadro (o voo do mapa da ilha).
 */
export function scrollNow(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: "instant" });
}

/*
 * Leva o foco do teclado para a seção, e não só a tela. Sem isso, quem usa
 * Tab continua no link do header e precisa atravessar a página toda de
 * novo. O tabindex -1 deixa a seção receber foco sem entrar na ordem do Tab,
 * e o preventScroll não briga com a rolagem que já começou.
 */
export function focusSection(id: string): void {
  const section = document.getElementById(id);
  if (!section) return;

  if (!section.hasAttribute("tabindex")) {
    section.setAttribute("tabindex", "-1");
    section.setAttribute("data-section-focus", "");
  }
  section.focus({ preventScroll: true });
}

/*
 * Vai para a seção: atualiza o #hash, leva o foco e rola. Perto, rolagem
 * suave; longe (mais de 1,5 tela), a cortina; com menos movimento, salto
 * seco. Devolve false quando a seção não existe (o link segue normal).
 * Enquanto uma cortina está no ar, um novo pedido é ignorado antes de mexer
 * no hash ou no foco: senão o endereço e o foco apontariam para uma seção
 * aonde a página não vai.
 */
export function goToSection(id: string, label: string) {
  const y = anchorTop(id);
  if (y === null) return false;
  if (moving) return true;

  setHash(id);
  focusSection(id);

  const far = Math.abs(y - window.scrollY) > window.innerHeight * FAR_SCREENS;

  if (prefersLessMotion()) {
    jumpTo(y);
    return true;
  }

  if (!far || !curtain) {
    scrollToY(y);
    return true;
  }

  moving = true;

  let jumped = false;
  let finished = false;

  // A página pode ter mudado de altura enquanto a cortina subia: mede de novo na hora do salto.
  const jump = () => {
    if (jumped) return;
    jumped = true;
    jumpTo(anchorTop(id) ?? y);
  };

  const done = () => {
    if (finished) return;
    finished = true;
    jump();
    moving = false;
  };

  window.setTimeout(jump, JUMP_GUARD_MS);
  window.setTimeout(done, DONE_GUARD_MS);

  try {
    curtain(label, jump, done);
  } catch {
    done();
  }
  return true;
}

/*
 * Resolve quando a landing está no endereço e com o catálogo pronto. Olha de
 * tempos em tempos em vez de ouvir o React: quem pede é uma página que já
 * saiu da tela, e a landing não sabe que alguém está esperando.
 */
export function landingReady(): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (window.location.pathname === "/" && document.querySelector(LANDING_READY)) {
        resolve();
        return;
      }
      window.setTimeout(check, READY_POLL_MS);
    };
    check();
  });
}

/*
 * Troca de página com a cortina das seções: ela sobe, a rota muda com a tela
 * coberta (navigate) e ela só desce quando whenReady() resolve, ou depois de
 * 8 s. Devolve false quando não há cortina ou o movimento está reduzido: aí o
 * link segue sozinho, como um link comum. Um pedido com a cortina no ar é
 * ignorado.
 */
export function goToPage(
  href: string,
  label: string,
  navigate: (href: string) => void,
  whenReady: () => Promise<void>,
): boolean {
  if (moving) return true;
  if (prefersLessMotion() || !curtain) return false;

  moving = true;

  let jumped = false;
  let finished = false;
  let release = (): void => undefined;
  const hold = new Promise<void>((resolve) => (release = resolve));

  const jump = () => {
    if (jumped) return;
    jumped = true;
    navigate(href);
    void whenReady().then(release);
  };

  const done = () => {
    if (finished) return;
    finished = true;
    jump();
    release();
    moving = false;
  };

  window.setTimeout(jump, JUMP_GUARD_MS);
  window.setTimeout(release, READY_GUARD_MS);
  window.setTimeout(done, READY_GUARD_MS + DONE_GUARD_MS);

  try {
    curtain(label, jump, done, hold);
  } catch {
    done();
  }
  return true;
}

/*
 * Ida de outra página para a landing, atrás da cortina. A cortina faz as vezes
 * da tela de carregamento: sem marcar o loader como feito, quem abriu o site
 * direto numa página de conta veria a cortina descer e a tela de carregamento
 * começar logo em seguida.
 */
export function goToLanding(label: string, push: (href: string) => void): boolean {
  const navigate = (href: string) => {
    document.documentElement.dataset.siteLoader = LOADER_DONE;
    push(href);
  };
  return goToPage("/", label, navigate, landingReady);
}
