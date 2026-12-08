"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { gsap, ScrollTrigger } from "@/app/_shared/lib/gsap";
import { headerBottom } from "@/app/_shared/lib/header-bottom";
import { prefersLessMotion, sceneRun } from "@/app/_shared/lib/motion";
import { clamp, range } from "@/app/_shared/lib/scroll-frame";
import { jumpTo } from "@/app/_shared/lib/section-nav";
import {
  IconChevronLeft,
  IconChevronRight,
} from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import SectionHeading from "@/app/(landing)/landing-layout/LandingMain/main-utils/SectionHeading/SectionHeading";
import GalleryDetail, { type DetailSource } from "@/app/(landing)/landing-layout/LandingMain/sections/GallerySection/GalleryDetail/GalleryDetail";
import GalleryPaper from "@/app/(landing)/landing-layout/LandingMain/sections/GallerySection/GalleryPaper/GalleryPaper";
import {
  captionPose,
  deckDepth,
  jitterFor,
  planSheet,
  PRINT_ASPECT,
  sceneTimeline,
  scenePose,
  type PrintPose,
  type Rect,
  type SceneGeometry,
} from "./gallery-layout";
import styles from "./GallerySection.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

/* A grade parada, a pilha do celular ou a cena da rolagem (ver wantMode). */
type Mode = "static" | "phone" | "scene";

/* A foto do detalhe e de onde ela foi aberta: da grade ou da mesa. */
type OpenPhoto = { index: number; fromGrid: boolean };

/* O que a seção pede ao motor do modo atual (a cena ou a pilha do celular). */
type Engine = {
  source: (index: number) => DetailSource | null;
  step?: (direction: number) => void;
  /* A pilha acompanha o detalhe: a foto aberta passa a ser a de cima. */
  sync?: (index: number) => void;
  /* Logo depois de um arrasto, o clique não abre o detalhe. */
  dragging?: () => boolean;
};

/* O último estilo escrito em cada cópia: só reescreve o que mudou. */
type PrintMemo = {
  /* O transform, a opacidade e a visibilidade da cópia. */
  t: string;
  o: string;
  v: string;
  /* A opacidade da sombra da mão (lift). */
  l: string;
  /* O --ga-inv: o inverso da escala da cópia. */
  inv: string;
  live: boolean;
  /* Rotação e escala da última pose, para o voo do detalhe partir delas. */
  r: number;
  s: number;
};

const COUNT = PHOTOS.length;

const LAST = COUNT - 1;

/* Até essa largura (px), o modo do celular: a pilha que se arrasta. */
const PHONE_MAX = 720;

/* A partir daí a mesa conta como aberta (data-spread) e o Tab não faz a cena saltar. */
const SPREAD_DONE = 0.985;

const TIMELINE = sceneTimeline(COUNT);

/*
 * Na régua única, 10 unidades da linha do tempo são um passo: a pilha (~30
 * cópias) vale 3, a mesa se abrindo quase 1.
 */
const UNITS_PER_STEP = 10;

/* Um desvio por foto, calculado uma vez: a pilha, a mesa e a grade usam o mesmo. */
const JITTER = PHOTOS.map((_, index) => jitterFor(index));

/* A espera entre esvaziar o status e escrever o texto novo nele. */
const SAY_DELAY_MS = 80;

/* A legenda leva 120 ms + 450 ms para entrar; antes disso, a troca seguinte é parada. */
const QUICK_CAPTION_MS = 570;

const TEXT = {
  table: "Cópias das fotos do hotel",
  hint: "Escolha uma foto para ver de perto",
  prev: "Anterior",
  next: "Próxima",
  more: "Ver todas",
  less: "Recolher",
} as const;

/* O nome de cada cópia e miniatura para o leitor de tela; a pilha também o anuncia. */
function photoLabel(index: number): string {
  return `${PHOTOS[index].title}, foto ${index + 1} de ${COUNT}`;
}

/* O modo que a tela pede agora: com menos movimento, sempre a grade parada. */
function wantMode(): Mode {
  if (prefersLessMotion()) return "static";
  return window.matchMedia(`(max-width: ${PHONE_MAX}px)`).matches ? "phone" : "scene";
}

/* A caixa de um elemento medida a partir do canto do palco. */
function relativeRect(rect: DOMRect, base: DOMRect): Rect {
  return { x: rect.left - base.left, y: rect.top - base.top, w: rect.width, h: rect.height };
}

/* A memória de uma cópia antes da primeira pose. */
function blankMemo(): PrintMemo {
  return { t: "", o: "", v: "", l: "", inv: "", live: false, r: 0, s: 1 };
}

/* Escreve a pose de uma cópia, campo por campo, só quando o texto muda. */
function writePrint(li: HTMLElement, lift: HTMLElement, memo: PrintMemo, pose: PrintPose): void {
  const t = `translate3d(${pose.x.toFixed(2)}px,${pose.y.toFixed(2)}px,0) rotate(${pose.r.toFixed(3)}deg) scale(${pose.s.toFixed(4)})`;
  if (t !== memo.t) li.style.transform = memo.t = t;
  const o = pose.o >= 0.999 ? "1" : pose.o <= 0.001 ? "0" : pose.o.toFixed(3);
  if (o !== memo.o) li.style.opacity = memo.o = o;
  const v = o === "0" ? "hidden" : "";
  if (v !== memo.v) li.style.visibility = memo.v = v;
  const l = pose.lift <= 0.001 ? "0" : pose.lift.toFixed(3);
  if (l !== memo.l) lift.style.opacity = memo.l = l;
  const inv = (1 / pose.s).toFixed(1);
  if (inv !== memo.inv) li.style.setProperty("--ga-inv", (memo.inv = inv));
  if (pose.live !== memo.live) li.toggleAttribute("data-live", (memo.live = pose.live));
  memo.r = pose.r;
  memo.s = pose.s;
}

/* A legenda da cena: visível com `alpha`, deslocada `dy` px. */
function writeCaption(element: HTMLElement, alpha: number, dy: number): void {
  if (alpha <= 0.001) {
    element.removeAttribute("data-on");
    element.style.opacity = "";
    element.style.transform = "";
    return;
  }
  element.setAttribute("data-on", "");
  element.style.opacity = alpha >= 0.999 ? "1" : alpha.toFixed(3);
  element.style.transform = Math.abs(dy) < 0.05 ? "" : `translate3d(0,${dy.toFixed(1)}px,0)`;
}

/* O contador "07 / 30" da cena e da pilha, reescrito só quando o texto muda. */
function writeCount(element: HTMLElement | null, index: number): void {
  const text = `${twoDigits(index + 1)} / ${twoDigits(COUNT)}`;
  if (element && element.textContent !== text) element.textContent = text;
}

/* A linha fina de progresso, de 0 a 1. */
function writeBar(element: HTMLElement | null, amount: number): void {
  if (element) element.style.transform = `scaleX(${clamp(amount).toFixed(4)})`;
}

/* O dedo andou mais na vertical: é rolagem da página, e o arrasto da pilha desiste. */
function looksLikeScroll(dx: number, dy: number): boolean {
  return Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx);
}

/*
 * A Galeria: as fotos do hotel como uma pilha de cópias impressas. A rolagem
 * empurra a cópia de cima e mostra a seguinte, com a legenda ao lado; no
 * fim, as cópias se espalham na mesa e cada uma abre o detalhe. No celular
 * a pilha se arrasta; com menos movimento (ou sem JS), fica a grade parada.
 */
export default function GallerySection() {
  const [mode, setMode] = useState<Mode>("static");
  const [built, setBuilt] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);
  const [detail, setDetail] = useState<OpenPhoto | null>(null);
  const [status, setStatus] = useState("");
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const tableRef = useRef<HTMLUListElement>(null);
  const caps = useRef<(HTMLDivElement | null)[]>([]);
  const prints = useRef<(HTMLLIElement | null)[]>([]);
  const printButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const lifts = useRef<(HTMLSpanElement | null)[]>([]);
  const thumbs = useRef<(HTMLLIElement | null)[]>([]);
  const thumbButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);
  const detailRef = useRef<OpenPhoto | null>(null);
  const closingRef = useRef(false);
  const awayRef = useRef<HTMLElement | null>(null);
  const sayTimer = useRef(0);
  const [seenMode, setSeenMode] = useState<Mode>(mode);

  // Trocou o modo (girou a tela, mudou o movimento): fecha o detalhe e a grade.
  if (mode !== seenMode) {
    setSeenMode(mode);
    setDetail(null);
    setGridOpen(false);
  }

  useEffect(() => {
    detailRef.current = detail;
  }, [detail]);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  // O modo certo antes da primeira pintura; muda junto com a tela e o movimento.
  useLayoutEffect(() => {
    const phone = window.matchMedia(`(max-width: ${PHONE_MAX}px)`);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMode(wantMode());

    update();
    phone.addEventListener("change", update);
    motion.addEventListener("change", update);
    return () => {
      phone.removeEventListener("change", update);
      motion.removeEventListener("change", update);
    };
  }, []);

  // A altura da seção muda com o modo e com o "Ver todas": as cenas de baixo medem de novo.
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [mode, gridOpen]);

  /* Anuncia `text` ao leitor de tela, pelo status escondido da seção. */
  const say = useCallback((text: string) => {
    window.clearTimeout(sayTimer.current);
    setStatus("");
    sayTimer.current = window.setTimeout(() => setStatus(text), SAY_DELAY_MS);
  }, []);

  // ---- a cena (tablet e computador) ---------------------------------------

  useEffect(() => {
    if (mode !== "scene") return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const pile = pileRef.current;
    const sheet = sheetRef.current;
    const table = tableRef.current;
    const hint = hintRef.current;
    const meter = meterRef.current;
    if (!section || !stage || !pile || !sheet || !table || !hint || !meter) return;

    const items = [...prints.current] as HTMLLIElement[];
    const buttons = [...printButtons.current] as HTMLButtonElement[];
    const shadows = [...lifts.current] as HTMLSpanElement[];
    const captions = [...caps.current] as HTMLDivElement[];
    const memos = items.map(blankMemo);
    const progress = { step: 0, spread: 0 };
    let geo: SceneGeometry | null = null;
    let spreadShown = false;

    items.forEach((li, index) => {
      li.style.zIndex = String(COUNT - index);
    });

    // Mede o palco: escolhe o arranjo, acha a pilha e planeja a mesa.
    const layout = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const side = width >= 1100 && width / height >= 1.15;
      stage.dataset.layout = side ? "side" : "stacked";
      stage.style.setProperty("--ga-top", `${Math.max(64, headerBottom()) + 24}px`);
      stage.style.setProperty("--ga-bottom", `${Math.round(Math.max(24, Math.min(64, height * 0.05)))}px`);

      const base = stage.getBoundingClientRect();
      const pileBox = relativeRect(pile.getBoundingClientRect(), base);
      const sheetBox = relativeRect(sheet.getBoundingClientRect(), base);
      const pw = Math.max(120, Math.floor(Math.min(pileBox.w * 0.9, (pileBox.h * 0.88) / PRINT_ASPECT)));
      const ph = pw * PRINT_ASPECT;
      const cx = pileBox.x + pileBox.w / 2;
      table.style.setProperty("--ga-pw", `${pw}px`);
      geo = {
        pw,
        ph,
        px: cx - pw / 2,
        py: pileBox.y + pileBox.h / 2 - ph / 2,
        jit: Math.max(4, pw * 0.014),
        out: width - cx + pw * 0.25,
        cells: planSheet(sheetBox, pw, width, JITTER),
      };
    };

    const render = () => {
      if (!geo) return;
      const { step, spread } = progress;

      for (let index = 0; index < COUNT; index += 1) {
        writePrint(items[index], shadows[index], memos[index], scenePose(index, step, spread, geo, JITTER));
        const caption = captionPose(index, step, spread, COUNT);
        writeCaption(captions[index], caption.alpha, caption.dy);
      }

      const fade = 1 - range(spread, 0, 0.12);
      meter.style.opacity = fade >= 0.999 ? "1" : fade.toFixed(3);
      const shown = range(spread, 0.7, 1);
      hint.style.opacity = shown.toFixed(3);
      hint.style.transform = shown >= 0.999 ? "" : `translate3d(0,${((1 - shown) * 8).toFixed(1)}px,0)`;
      writeCount(countRef.current, Math.min(LAST, Math.floor(step + 0.55)));
      writeBar(barRef.current, (step + spread) / COUNT);

      const done = spread >= SPREAD_DONE;
      if (done !== spreadShown) stage.toggleAttribute("data-spread", (spreadShown = done));
    };

    layout();
    render();

    // A seção ganha a altura do percurso antes de cada medição do ScrollTrigger.
    const setRun = () => section.style.setProperty("--ga-run", `${sceneRun(TIMELINE.total / UNITS_PER_STEP)}px`);
    setRun();
    ScrollTrigger.addEventListener("refreshInit", setRun);

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      onUpdate: render,
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onRefresh: () => {
          layout();
          render();
        },
      },
    });
    timeline.to(progress, { step: LAST, duration: LAST }, TIMELINE.lead);
    timeline.to(progress, { spread: 1, duration: TIMELINE.spread }, TIMELINE.spreadAt);
    timeline.to({}, { duration: TIMELINE.hold }, TIMELINE.spreadAt + TIMELINE.spread);
    setBuilt(true);

    // Tab para dentro das cópias antes de a mesa se abrir: elas ainda estão
    // empilhadas. A cena salta para a mesa aberta e só então o foco pousa.
    const onFocusIn = (event: FocusEvent) => {
      if (detailRef.current || closingRef.current) return;
      const target = event.target;
      if (!(target instanceof HTMLElement) || !buttons.includes(target as HTMLButtonElement)) return;
      if (!target.matches(":focus-visible") || progress.spread >= SPREAD_DONE) return;
      const trigger = timeline.scrollTrigger;
      if (!trigger) return;
      const at = (TIMELINE.spreadAt + TIMELINE.spread + TIMELINE.hold * 0.5) / TIMELINE.total;
      jumpTo(trigger.start + (trigger.end - trigger.start) * at);
      render();
      target.focus({ preventScroll: true });
    };
    section.addEventListener("focusin", onFocusIn);

    engine.current = {
      source: (index) => {
        const memo = memos[index];
        if (!geo || memo.v === "hidden" || Number(memo.o || "1") < 0.6) return null;
        return { el: items[index], button: buttons[index], r: memo.r, s: memo.s };
      },
    };

    return () => {
      section.removeEventListener("focusin", onFocusIn);
      ScrollTrigger.removeEventListener("refreshInit", setRun);
      section.style.removeProperty("--ga-run");
      timeline.scrollTrigger?.kill();
      timeline.kill();
      engine.current = null;
      items.forEach((li, index) => {
        li.removeAttribute("style");
        li.removeAttribute("data-live");
        shadows[index].style.opacity = "";
      });
      captions.forEach((caption, index) => {
        caption.style.opacity = "";
        caption.style.transform = "";
        caption.toggleAttribute("data-on", index === 0);
      });
      meter.style.opacity = "";
      hint.style.opacity = "";
      hint.style.transform = "";
      if (barRef.current) barRef.current.style.transform = "";
      stage.removeAttribute("data-spread");
      stage.removeAttribute("data-layout");
      stage.style.removeProperty("--ga-top");
      stage.style.removeProperty("--ga-bottom");
      table.style.removeProperty("--ga-pw");
      setBuilt(false);
    };
  }, [mode]);

  // ---- a pilha do celular -------------------------------------------------

  useEffect(() => {
    if (mode !== "phone") return;
    const table = tableRef.current;
    if (!table) return;

    const items = [...prints.current] as HTMLLIElement[];
    const buttons = [...printButtons.current] as HTMLButtonElement[];
    const captions = [...caps.current] as HTMLDivElement[];
    const deck = { current: 0, suppress: false };
    let drag: { id: number; x: number; y: number; t: number; dx: number; moved: boolean } | null = null;
    let geo = { width: 0, height: 0, pw: 0, ph: 0, px: 0, py: 0, jit: 0 };
    let suppressTimer = 0;

    const layout = () => {
      const width = table.clientWidth;
      const height = table.clientHeight;
      const pw = Math.max(120, Math.floor(Math.min(width * 0.84, (height * 0.84) / PRINT_ASPECT)));
      const ph = pw * PRINT_ASPECT;
      table.style.setProperty("--ga-pw", `${pw}px`);
      geo = { width, height, pw, ph, px: (width - pw) / 2, py: (height - ph) / 2, jit: Math.max(3, pw * 0.014) };
    };

    const pose = (index: number) => {
      const depth = deckDepth(index, deck.current, COUNT);
      const item = JITTER[index];
      return {
        x: geo.px + (depth ? item.ox * geo.jit : 0),
        y: geo.py + (depth ? item.oy * geo.jit : 0),
        rotation: depth ? item.rot : item.top,
        opacity: depth <= 3 ? 1 : 0,
        depth,
      };
    };

    // Só a cópia de cima entra no Tab e no leitor de tela.
    const marks = () => {
      items.forEach((li, index) => {
        const top = deckDepth(index, deck.current, COUNT) === 0;
        li.toggleAttribute("data-top", top);
        buttons[index].tabIndex = top ? 0 : -1;
        if (top) buttons[index].removeAttribute("aria-hidden");
        else buttons[index].setAttribute("aria-hidden", "true");
      });
    };

    const apply = (instant: boolean, skip = -1) => {
      items.forEach((li, index) => {
        if (index === skip) return;
        const { depth, ...vars } = pose(index);
        li.style.zIndex = String(COUNT - depth);
        if (instant) {
          gsap.killTweensOf(li);
          gsap.set(li, vars);
        } else {
          gsap.to(li, { ...vars, duration: 0.5, ease: "power2.out", overwrite: true });
        }
      });
      marks();
    };

    // A legenda troca parada quando a anterior ainda está entrando: nada pisca.
    let lastCaption = 0;
    const showCaption = (smooth: boolean) => {
      const now = performance.now();
      const animate = smooth && now - lastCaption > QUICK_CAPTION_MS;
      lastCaption = now;
      writeCount(countRef.current, deck.current);
      writeBar(barRef.current, (deck.current + 1) / COUNT);
      captions.forEach((caption, index) => {
        const on = index === deck.current;
        if (!animate) {
          gsap.killTweensOf(caption);
          caption.style.opacity = "";
          caption.style.transform = "";
          caption.toggleAttribute("data-on", on);
          return;
        }
        if (on) {
          caption.setAttribute("data-on", "");
          gsap.fromTo(caption, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, delay: 0.12, ease: "power2.out", overwrite: true });
        } else if (caption.hasAttribute("data-on")) {
          gsap.to(caption, {
            opacity: 0,
            y: -6,
            duration: 0.18,
            ease: "power1.in",
            overwrite: true,
            onComplete: () => {
              caption.removeAttribute("data-on");
              caption.style.opacity = "";
              caption.style.transform = "";
            },
          });
        }
      });
    };

    // Para a frente, a cópia de cima é jogada para a esquerda e volta ao fundo;
    // para trás, a anterior vem da esquerda para o topo.
    const step = (direction: number) => {
      const hadFocus = table.contains(document.activeElement);
      const throwX = -(geo.width * 0.9 + geo.pw * 0.2);

      if (direction > 0) {
        const leaving = deck.current;
        const li = items[leaving];
        deck.current = (deck.current + 1) % COUNT;
        li.style.zIndex = String(COUNT + 1);
        gsap.to(li, {
          x: geo.px + throwX,
          y: geo.py - geo.ph * 0.04,
          rotation: JITTER[leaving].top - 9,
          opacity: 0,
          duration: 0.42,
          ease: "power2.in",
          overwrite: true,
          onComplete: () => {
            const { depth, ...vars } = pose(leaving);
            li.style.zIndex = String(COUNT - depth);
            gsap.set(li, vars);
          },
        });
        apply(false, leaving);
      } else {
        deck.current = (deck.current - 1 + COUNT) % COUNT;
        const coming = deck.current;
        const li = items[coming];
        const rest = pose(coming);
        li.style.zIndex = String(COUNT + 1);
        gsap.fromTo(
          li,
          { x: geo.px + throwX, y: geo.py - geo.ph * 0.04, rotation: JITTER[coming].top - 9, opacity: 0 },
          {
            x: rest.x,
            y: rest.y,
            rotation: rest.rotation,
            opacity: 1,
            duration: 0.5,
            ease: "power2.out",
            overwrite: true,
            onComplete: () => {
              li.style.zIndex = String(COUNT);
            },
          },
        );
        apply(false, coming);
      }

      showCaption(true);
      say(photoLabel(deck.current));
      if (hadFocus) buttons[deck.current].focus({ preventScroll: true });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    };

    // Arrastar a cópia de cima: para a esquerda, a próxima; para a direita
    // (com resistência), a anterior volta para o topo.
    const onPointerDown = (event: PointerEvent) => {
      if (event.button > 0 || !items[deck.current].contains(event.target as Node)) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now(), dx: 0, moved: false };
      deck.suppress = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (looksLikeScroll(dx, dy)) {
          drag = null;
          return;
        }
        if (Math.abs(dx) < 8) return;
        drag.moved = true;
        deck.suppress = true;
        drag.t = performance.now();
        try {
          table.setPointerCapture(event.pointerId);
        } catch {
          // Sem a captura o arrasto segue, só pode perder o dedo fora da mesa.
        }
      }
      drag.dx = dx;
      const rest = pose(deck.current);
      const shown = dx < 0 ? dx : dx * 0.35;
      gsap.set(items[deck.current], { x: rest.x + shown, rotation: rest.rotation + shown * 0.03, overwrite: true });
    };

    const endDrag = (event: PointerEvent, cancelled: boolean) => {
      if (!drag || event.pointerId !== drag.id) return;
      const ended = drag;
      drag = null;
      if (!ended.moved) return;
      const fast = Math.abs(ended.dx) / Math.max(1, performance.now() - ended.t) > 0.6;
      const far = Math.abs(ended.dx) > geo.width * 0.22;
      if (!cancelled && ended.dx < 0 && (far || fast)) step(1);
      else if (!cancelled && ended.dx > 0 && (far || fast)) step(-1);
      else apply(false);
      window.clearTimeout(suppressTimer);
      suppressTimer = window.setTimeout(() => {
        deck.suppress = false;
      }, 60);
    };

    const onPointerUp = (event: PointerEvent) => endDrag(event, false);
    const onPointerCancel = (event: PointerEvent) => endDrag(event, true);

    // Girar o aparelho muda a largura: a pilha acompanha.
    const onResize = () => {
      if (detailRef.current) return;
      layout();
      apply(true);
    };

    layout();
    apply(true);
    showCaption(false);
    setBuilt(true);

    table.addEventListener("keydown", onKeyDown);
    table.addEventListener("pointerdown", onPointerDown);
    table.addEventListener("pointermove", onPointerMove);
    table.addEventListener("pointerup", onPointerUp);
    table.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("resize", onResize);

    engine.current = {
      step,
      sync: (index) => {
        deck.current = index;
        apply(true);
        showCaption(false);
      },
      dragging: () => deck.suppress,
      source: (index) => {
        if (deckDepth(index, deck.current, COUNT) !== 0) return null;
        return {
          el: items[index],
          button: buttons[index],
          r: Number(gsap.getProperty(items[index], "rotation")) || 0,
          s: 1,
        };
      },
    };

    return () => {
      window.clearTimeout(suppressTimer);
      table.removeEventListener("keydown", onKeyDown);
      table.removeEventListener("pointerdown", onPointerDown);
      table.removeEventListener("pointermove", onPointerMove);
      table.removeEventListener("pointerup", onPointerUp);
      table.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("resize", onResize);
      engine.current = null;
      gsap.killTweensOf([...items, ...captions]);
      items.forEach((li, index) => {
        li.removeAttribute("style");
        li.removeAttribute("data-top");
        buttons[index].tabIndex = 0;
        buttons[index].removeAttribute("aria-hidden");
      });
      captions.forEach((caption, index) => {
        caption.style.opacity = "";
        caption.style.transform = "";
        caption.toggleAttribute("data-on", index === 0);
      });
      table.style.removeProperty("--ga-pw");
      setBuilt(false);
    };
  }, [mode, say]);

  // ---- o detalhe ----------------------------------------------------------

  // A grade está na tela? (escondida pelo "Ver todas" ou pelo modo cena, não.)
  const gridShown = () => {
    const grid = gridRef.current;
    return Boolean(grid && !grid.hidden && grid.getClientRects().length > 0);
  };

  /* A miniatura da grade como origem do detalhe, com a rotação que ela tem na grade. */
  const thumbSource = (index: number): DetailSource | null => {
    const li = thumbs.current[index];
    const button = thumbButtons.current[index];
    if (!li || !button) return null;
    return { el: li, button, r: JITTER[index].sr * 0.55, s: 1 };
  };

  const getSource = useCallback((index: number): DetailSource | null => {
    if (detailRef.current?.fromGrid && gridShown()) return thumbSource(index);
    return engine.current?.source(index) ?? (gridShown() ? thumbSource(index) : null);
  }, []);

  const setAway = useCallback((button: HTMLElement | null) => {
    awayRef.current?.removeAttribute("data-away");
    awayRef.current = button;
    button?.setAttribute("data-away", "");
  }, []);

  const openPhoto = (index: number, fromGrid: boolean) => (event: MouseEvent) => {
    if (detail || closingRef.current) return;
    if (!fromGrid && engine.current?.dragging?.()) {
      event.preventDefault();
      return;
    }
    const next = { index, fromGrid };
    detailRef.current = next;
    setDetail(next);
  };

  const stepDetail = useCallback((index: number) => {
    const current = detailRef.current;
    if (!current) return;
    const next = { ...current, index };
    detailRef.current = next;
    setDetail(next);
    if (!current.fromGrid) engine.current?.sync?.(index);
  }, []);

  const closeDetail = useCallback(() => {
    closingRef.current = true;
    setDetail(null);
  }, []);

  // O foco volta para a cópia logo depois do fechamento; dois quadros depois a
  // seção volta a ouvir o Tab (senão esse foco faria a cena saltar).
  const detailClosed = useCallback(() => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        closingRef.current = false;
      }),
    );
  }, []);

  return (
    <section
      ref={sectionRef}
      id="galeria"
      className={styles.root}
      data-mode={mode}
      data-built={built ? "" : undefined}
      data-cue-off
      aria-labelledby="gallery-title"
    >
      <div ref={stageRef} className={styles.stage}>
        <div className={styles.frame}>
          <div className={styles.headbox}>
            <SectionHeading
              id="gallery-title"
              kicker="Galeria"
              title={[`${capitalize(numberWords(COUNT, true))} fotos, `, "um hotel inteiro."]}
            />
          </div>
          <p ref={hintRef} className={styles.hint}>
            {TEXT.hint}
          </p>
          <div ref={pileRef} className={styles.pile} aria-hidden="true" />
          <div ref={sheetRef} className={styles.sheet} aria-hidden="true" />

          <div className={styles.caps} aria-hidden="true">
            <div ref={meterRef} className={styles.meter}>
              <span ref={countRef} className={styles.count} />
              <span className={styles.line}>
                <span ref={barRef} />
              </span>
            </div>
            <div className={styles.capstack}>
              {PHOTOS.map((photo, index) => (
                <div
                  key={photo.file}
                  ref={(element) => {
                    caps.current[index] = element;
                  }}
                  className={styles.cap}
                  data-on={index === 0 ? "" : undefined}
                >
                  <span className={styles.capKicker}>{photo.kicker}</span>
                  <p className={styles.capTitle}>{photo.title}</p>
                  <p className={styles.capText}>{photo.caption}</p>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.controls}>
            <div className={styles.steps}>
              <button type="button" className={styles.step} onClick={() => engine.current?.step?.(-1)}>
                <IconChevronLeft />
                <span>{TEXT.prev}</span>
              </button>
              <button type="button" className={styles.step} onClick={() => engine.current?.step?.(1)}>
                <span>{TEXT.next}</span>
                <IconChevronRight />
              </button>
            </div>
            <button
              type="button"
              className={styles.more}
              aria-expanded={gridOpen}
              aria-label={gridOpen ? undefined : `${TEXT.more} (${COUNT} fotos)`}
              onClick={() => setGridOpen((open) => !open)}
            >
              {gridOpen ? TEXT.less : TEXT.more}
              {!gridOpen && <span aria-hidden="true">{COUNT}</span>}
            </button>
          </div>

          <ul
            ref={gridRef}
            className={styles.grid}
            aria-label={TEXT.table}
            hidden={!gridOpen && mode !== "static"}
          >
            {PHOTOS.map((photo, index) => (
              <li
                key={photo.file}
                ref={(element) => {
                  thumbs.current[index] = element;
                }}
                className={styles.thumb}
                style={{ "--r": `${(JITTER[index].sr * 0.55).toFixed(2)}deg` } as CSSProperties}
              >
                <button
                  ref={(element) => {
                    thumbButtons.current[index] = element;
                  }}
                  type="button"
                  className={styles.thumbButton}
                  aria-label={photoLabel(index)}
                  aria-haspopup="dialog"
                  onClick={openPhoto(index, true)}
                >
                  <GalleryPaper
                    file={photo.file}
                    alt=""
                    sizes="(min-width: 1100px) 22vw, (min-width: 768px) 30vw, 46vw"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <ul ref={tableRef} className={styles.table} aria-label={TEXT.table}>
          {PHOTOS.map((photo, index) => (
            <li
              key={photo.file}
              ref={(element) => {
                prints.current[index] = element;
              }}
              className={styles.print}
            >
              <button
                ref={(element) => {
                  printButtons.current[index] = element;
                }}
                type="button"
                className={styles.printButton}
                aria-label={photoLabel(index)}
                aria-haspopup="dialog"
                onClick={openPhoto(index, false)}
              >
                <span
                  ref={(element) => {
                    lifts.current[index] = element;
                  }}
                  className={styles.lift}
                />
                <GalleryPaper
                  className={styles.printPaper}
                  file={photo.file}
                  alt=""
                  sizes="(min-width: 1100px) 56vw, (min-width: 768px) 90vw, 84vw"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className={styles.hidden} role="status">
        {status}
      </p>

      <GalleryDetail
        index={detail?.index ?? null}
        getSource={getSource}
        onAway={setAway}
        onStep={stepDetail}
        onClose={closeDetail}
        onClosed={detailClosed}
      />
    </section>
  );
}
