import type Lenis from "lenis";
import { LOADER_DONE } from "@/app/_shared/overlays/SiteLoader/site-loader-script";
import { keepTvPreview } from "@/app/_shared/lib/device/tv-booking-request";
import { pathOf } from "./pages";
import { ScrollTrigger } from "./gsap";
import { prefersLessMotion } from "./motion";

/*
 * O topo de uma seção calculado pela própria cena, em px na página. Uma cena
 * presa (a Abertura) sabe onde cada trecho dela começa melhor que a medida do
 * elemento.
 */
type Anchor = () => number;

/*
 * A cortina cobre a tela, chama jump() coberta e avisa done() no fim. Numa
 * troca de página vem também hold: a cortina fica fechada até ele resolver
 * (a página nova pronta), senão ela abriria sobre uma tela ainda vazia.
 */
type Curtain = (label: string, jump: () => void, done: () => void, hold?: Promise<void>) => void;

/* O que um clique de link precisa dizer para a cortina decidir se entra. */
type LinkClick = {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  preventDefault: () => void;
};

/* O aviso de "a página saltou": o header escuta para reaparecer depois de um salto. */
export const JUMP_EVENT = "aegir:jump";

/* A partir de quantas telas de distância a ida a uma seção usa a cortina, e não a rolagem suave. */
const FAR_SCREENS = 1.5;

/* Redes de segurança da cortina: o salto sai até 800 ms e a navegação se solta até 2,4 s, mesmo que a cortina falhe. */
const JUMP_GUARD_MS = 800;
const DONE_GUARD_MS = 2400;

/* Numa troca de página, a cortina espera a página nova no máximo 8 s (o mesmo teto da tela de carregamento). */
const READY_GUARD_MS = 8000;

/*
 * Uma página está pronta quando o conteúdo dela chegou: o <main> (ou, na TV,
 * o palco com data-catalog) está no lugar e nenhum catálogo ainda carrega.
 * Quem busca dados ao abrir (a landing, as acomodações, a suíte, as
 * reservas) marca data-catalog="loading" até a busca terminar, com dados ou
 * erro; na landing, é a mesma marca que a tela de carregamento espera. As
 * marcas são procuradas de 100 em 100 ms.
 */
const PAGE_CONTENT = "main, [data-catalog]";
const CATALOG_LOADING = '[data-catalog="loading"]';
const READY_POLL_MS = 100;

/*
 * O estado da navegação, um só para a página inteira:
 * - anchors: os topos que as cenas calculam (setAnchor);
 * - lenis e curtain: a rolagem suave e a cortina, quando montadas;
 * - moving: uma cortina está no ar; um pedido de seção é ignorado, e o de
 *   página espera (movingTo é o destino dela, queued o pedido guardado);
 * - hashLocked: o #hash não muda (lockHash);
 * - holds: quantos diálogos seguram a página (holdScroll).
 */
const anchors = new Map<string, Anchor>();
let lenis: Lenis | null = null;
let curtain: Curtain | null = null;
let moving = false;
let movingTo: string | null = null;
let queued: (() => void) | null = null;
let hashLocked = false;
let holds = 0;

/*
 * O topo de cada seção, na página, só muda quando a página muda de tamanho.
 * Guardado, ele não é medido a cada quadro da rolagem: medir depois de uma
 * cena escrever estilos (a Ilha, a Abertura) força o navegador a refazer o
 * layout no meio do quadro, e a rolagem engasga.
 */
const measuredTops = new Map<string, number>();
let watchingLayout = false;

/* Trava o #hash: enquanto a trava vale, o setHash não mexe no endereço. */
export function lockHash(locked: boolean): void {
  hashLocked = locked;
}

/* O Lenis montado (ou null ao desmontar), para as idas usarem a rolagem suave dele. */
export function setLenis(instance: Lenis | null): void {
  lenis = instance;
}

/*
 * Um diálogo fora dos painéis (o visualizador da suíte) segura a página:
 * Lenis para e o <html> não rola. Os painéis laterais fazem o mesmo pelo
 * PanelProvider; o SmoothScrollProvider pergunta isHeld() para não soltar
 * o Lenis enquanto o diálogo está aberto.
 *
 * É uma contagem, não um liga/desliga: com dois diálogos (a galeria aberta
 * por cima de outro), o primeiro a fechar soltava a página embaixo do que
 * continuava aberto. Só o último solta.
 */
export function holdScroll(on: boolean): void {
  holds = on ? holds + 1 : Math.max(0, holds - 1);
  const held = holds > 0;
  document.documentElement.style.overflow = held ? "hidden" : "";
  if (on) lenis?.stop();
  else if (!held) lenis?.start();
}

/* Um diálogo está segurando a página agora? */
export function isHeld(): boolean {
  return holds > 0;
}

/*
 * Registra a cortina montada. Devolve a função que a tira, que só apaga se
 * nenhuma outra cortina tomou o lugar nesse meio-tempo.
 */
export function setCurtain(next: Curtain): () => void {
  curtain = next;
  return () => {
    if (curtain === next) curtain = null;
  };
}

/*
 * Registra o topo calculado de uma seção. Devolve a função que o tira, que só
 * apaga se ninguém registrou outro para a mesma seção nesse meio-tempo.
 */
export function setAnchor(id: string, anchor: Anchor): () => void {
  anchors.set(id, anchor);
  return () => {
    if (anchors.get(id) === anchor) anchors.delete(id);
  };
}

/*
 * Escreve o #hash sem criar uma entrada no histórico, para o Voltar não
 * passar por cada seção. Não escreve com a trava ligada nem quando já está
 * igual.
 */
export function setHash(id: string): void {
  if (hashLocked || window.location.hash === `#${id}`) {
    return;
  }
  window.history.replaceState(window.history.state, "", `#${id}`);
}

/* Esquece os topos guardados: o próximo anchorTop mede de novo. */
function forgetTops(): void {
  measuredTops.clear();
}

/*
 * Começa a vigiar o tamanho da página, uma vez só: uma seção que cresce ou
 * encolhe muda a altura do <body>, e a janela pode mudar de tamanho.
 */
function watchLayout(): void {
  if (watchingLayout || typeof ResizeObserver === "undefined") return;
  watchingLayout = true;
  new ResizeObserver(forgetTops).observe(document.body);
  window.addEventListener("resize", forgetTops);
}

/*
 * O topo da seção na página, em px: o que a cena registrou, senão o guardado,
 * senão a medida (do .pin-spacer, quando a seção está presa pelo
 * ScrollTrigger). null quando a seção não existe.
 */
export function anchorTop(id: string): number | null {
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

/* Rola até y suavemente: pelo Lenis quando ele existe, senão pela janela. */
export function scrollToY(y: number): void {
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { duration: 1.1, force: true });
    return;
  }
  window.scrollTo({ top: y, behavior: prefersLessMotion() ? "auto" : "smooth" });
}

/*
 * Salta seco até y e leva as animações do ScrollTrigger ao fim, para a cena
 * de destino aparecer já pronta. Depois avisa o JUMP_EVENT.
 */
export function jumpTo(y: number): void {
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
export function scrollNow(y: number): void {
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
 * A cortina terminou: a navegação fica livre e o pedido de página que
 * chegou com ela no ar segue agora. No quadro seguinte, não aqui dentro:
 * quem chama done() ainda está fechando a cortina que acabou.
 */
function finishMoving(): void {
  moving = false;
  movingTo = null;
  const next = queued;
  queued = null;
  if (next) window.setTimeout(next, 0);
}

/*
 * Vai para a seção: atualiza o #hash, leva o foco e rola. Perto, rolagem
 * suave; longe (mais de 1,5 tela), a cortina; com menos movimento, salto
 * seco. Devolve false quando a seção não existe (o link segue normal).
 * Enquanto uma cortina está no ar, um novo pedido é ignorado antes de mexer
 * no hash ou no foco: senão o endereço e o foco apontariam para uma seção
 * aonde a página não vai.
 *
 * O salto mede o topo de novo: a página pode ter mudado de altura enquanto a
 * cortina subia.
 */
export function goToSection(id: string, label: string): boolean {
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

  const jump = () => {
    if (jumped) return;
    jumped = true;
    jumpTo(anchorTop(id) ?? y);
  };

  const done = () => {
    if (finished) return;
    finished = true;
    jump();
    finishMoving();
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
 * Resolve quando a página `pathname` está no endereço, com o conteúdo no
 * lugar e sem catálogo carregando (PAGE_CONTENT e CATALOG_LOADING). Se o
 * endereço sai da página de origem para outro que não o pedido, a página
 * pedida redirecionou (na TV, /acomodacoes vira a landing): vale a página
 * aonde ela levou. Olha de
 * tempos em tempos em vez de ouvir o React: quem pede é uma página que já
 * saiu da tela, e a nova não sabe que alguém está esperando. Desiste no prazo
 * da cortina (READY_GUARD_MS): depois dele a cortina já desceu sozinha, e
 * olhar para sempre só gastaria.
 */
export function pageReady(pathname: string): Promise<void> {
  const deadline = Date.now() + READY_GUARD_MS;
  const origin = window.location.pathname;

  return new Promise((resolve) => {
    const check = () => {
      const here = window.location.pathname;
      const arrived =
        (here === pathname || here !== origin) &&
        document.querySelector(PAGE_CONTENT) !== null &&
        document.querySelector(CATALOG_LOADING) === null;
      if (arrived || Date.now() >= deadline) {
        resolve();
        return;
      }
      window.setTimeout(check, READY_POLL_MS);
    };
    check();
  });
}

/* A landing no endereço e com o catálogo pronto (o <main> dela nasce "loading"). */
export function landingReady(): Promise<void> {
  return pageReady("/");
}

/*
 * Troca de página com a cortina das seções: ela sobe, a rota muda com a tela
 * coberta (navigate) e ela só desce quando whenReady() resolve, ou depois de
 * 8 s. Devolve false quando não há cortina ou o movimento está reduzido: aí o
 * link segue sozinho, como um link comum. Sem cortina, a resposta sai antes
 * de perguntar pelo movimento.
 *
 * Um pedido com a cortina no ar não é perdido: fica guardado (só o último)
 * e segue quando ela termina. Ignorá-lo devolvendo true deixava quem pediu
 * sem sair da página (a conta excluída nunca voltava ao início). O mesmo
 * destino da cortina no ar não repete a troca, e um destino que já é a
 * página atual quando a vez dele chega também não.
 */
export function goToPage(
  href: string,
  label: string,
  navigate: (href: string) => void,
  whenReady: () => Promise<void>,
): boolean {
  if (moving) {
    queued =
      href === movingTo
        ? null
        : () => {
            if (pathOf(href) === window.location.pathname) return;
            if (!goToPage(href, label, navigate, whenReady)) navigate(href);
          };
    return true;
  }
  if (!curtain || prefersLessMotion()) return false;

  moving = true;
  movingTo = href;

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
    finishMoving();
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
export function goToLanding(label: string, push: (href: string) => void, href = "/"): boolean {
  const navigate = (target: string) => {
    document.documentElement.dataset.siteLoader = LOADER_DONE;
    push(target);
  };
  return goToPage(href, label, navigate, landingReady);
}

/*
 * A troca de página atrás da cortina, para qualquer endereço do site: a ida
 * a / (com ou sem #seção) é a da landing (goToLanding); as outras esperam a
 * página de destino ficar pronta (pageReady). Devolve false quando a troca
 * deve seguir sozinha (sem cortina ou com menos movimento). Na prévia da TV,
 * o #tv vai junto (keepTvPreview).
 */
export function curtainTo(link: string, label: string, navigate: (href: string) => void): boolean {
  const href = keepTvPreview(link, window.location.hash);
  const pathname = pathOf(href);
  if (pathname === "/") return goToLanding(label, navigate, href);
  return goToPage(href, label, navigate, () => pageReady(pathname));
}

/*
 * Um link para outra página do site, atrás da cortina (o CurtainLink usa
 * este). A cortina desce quando a página de destino fica pronta. Com
 * Ctrl/⌘/Shift/Alt ou outro botão, o link abre em outra aba ou janela, como
 * sempre; na mesma página (só o #hash muda), sem cortina, ou com menos
 * movimento, ele segue como um link comum. Só na prévia da TV o link comum
 * vira um push com o #tv, porque o href do <a> não o tem.
 */
export function followWithCurtain(
  event: LinkClick,
  href: string,
  label: string,
  push: (href: string) => void,
): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (pathOf(href) === window.location.pathname) return;
  if (curtainTo(href, label, push)) {
    event.preventDefault();
    return;
  }
  const kept = keepTvPreview(href, window.location.hash);
  if (kept === href) return;
  event.preventDefault();
  push(kept);
}
