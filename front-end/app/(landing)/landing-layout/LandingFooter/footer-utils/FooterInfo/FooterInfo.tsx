"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ARRIVAL, HOURS, STAY, type InfoRow } from "@/app/_shared/lib/data/hotel-info";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import styles from "./FooterInfo.module.scss";

type InfoBlock = { id: string; title: string; rows: readonly InfoRow[] };

/* Uma lista por vez. Para voltar "Bom saber", acrescente { id: "combinados", title: "Bom saber", rows: POLICIES }. */
const INFO: readonly InfoBlock[] = [
  { id: "estadia", title: "Estadia", rows: STAY },
  { id: "chegada", title: "Como chegar", rows: ARRIVAL },
  { id: "horarios", title: "Horários", rows: HOURS },
];

/* A velha sai em 135 ms; a nova entra de 90 a 315 ms. */
const SWITCH_MS = 300;

/* Abaixo disto a coluna é única e a caixa segue a altura da aba escolhida (veja o SCSS). */
const NARROW = "(max-width: 879.98px)";

type Switch = { from: number; fromOpacity: number; fromHeight: number };

/*
 * As informações práticas em abas (padrão WAI-ARIA, ativação automática): só a
 * aba escolhida entra no Tab; ←/→ andam e escolhem, Home/End vão às pontas. A
 * troca cruza as listas em ~300 ms; com menos movimento, na hora.
 */
export default function FooterInfo() {
  const [current, setCurrent] = useState(0);
  const [leaving, setLeaving] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const running = useRef<Animation[]>([]);
  const pending = useRef<Switch | null>(null);

  // Termina na hora a troca em curso: a lista que sai some, a nova fica.
  function stop() {
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    boxRef.current?.removeAttribute("data-resizing");
  }

  function select(index: number, moveFocus: boolean) {
    const count = INFO.length;
    const next = ((index % count) + count) % count;
    if (moveFocus) tabRefs.current[next]?.focus();
    if (next === current) return;

    const box = boxRef.current;
    const old = panelRefs.current[current];
    const animate = !!box && !!old && typeof box.animate === "function" && !prefersLessMotion();
    // Medido antes de trocar: no meio de outra troca, a opacidade e a altura de agora.
    pending.current = animate
      ? {
          from: current,
          fromOpacity: Number(getComputedStyle(old).opacity) || 0,
          fromHeight: box.getBoundingClientRect().height,
        }
      : null;
    stop();
    setLeaving(animate ? current : -1);
    setCurrent(next);
  }

  useLayoutEffect(() => {
    const job = pending.current;
    pending.current = null;
    const box = boxRef.current;
    const old = job && panelRefs.current[job.from];
    const entering = panelRefs.current[current];
    if (!job || !box || !old || !entering) return;

    // A velha continua visível por cima (mesma célula da grade) e some; a nova entra.
    const animations = [
      old.animate([{ opacity: job.fromOpacity }, { opacity: 0 }], {
        duration: SWITCH_MS * 0.45,
        easing: "cubic-bezier(0.55, 0, 1, 0.45)",
        fill: "forwards",
      }),
      entering.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: SWITCH_MS * 0.75,
        delay: SWITCH_MS * 0.3,
        easing: "cubic-bezier(0.33, 1, 0.68, 1)",
        fill: "backwards",
      }),
    ];
    // Na coluna única a caixa vai da altura velha à nova junto com a troca.
    if (window.matchMedia(NARROW).matches) {
      const toHeight = entering.getBoundingClientRect().height;
      if (Math.abs(toHeight - job.fromHeight) > 1) {
        box.setAttribute("data-resizing", "");
        animations.push(
          box.animate([{ height: `${job.fromHeight}px` }, { height: `${toHeight}px` }], {
            duration: SWITCH_MS,
            easing: "cubic-bezier(0.65, 0, 0.35, 1)",
            fill: "forwards",
          }),
        );
      }
    }
    running.current = animations;

    // A troca acaba quando a nova termina de entrar; sem quadros (aba em segundo plano), pelo relógio.
    const done = animations[1];
    const finish = () => {
      if (running.current[1] !== done) return;
      stop();
      setLeaving(-1);
    };
    done.finished.then(finish).catch(() => {
      // Cancelada por outra troca: quem cancelou já arrumou.
    });
    const timer = window.setTimeout(finish, SWITCH_MS * 1.2 + 200);
    return () => window.clearTimeout(timer);
  }, [current]);

  // Desligaram as animações no meio de uma troca: termina já.
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (!motion.matches) return;
      stop();
      setLeaving(-1);
    };
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      stop();
    };
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = tabRefs.current.findIndex((tab) => tab === document.activeElement);
    if (at < 0) return;
    const target = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: INFO.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    select(target, true);
  }

  return (
    <div className={styles.root}>
      <div className={styles.tabs} role="tablist" aria-label="Informações práticas" onKeyDown={onKeyDown}>
        {INFO.map((block, index) => (
          <button
            key={block.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            id={`ft-tab-${block.id}`}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={index === current}
            aria-controls={`ft-panel-${block.id}`}
            tabIndex={index === current ? 0 : -1}
            onClick={() => select(index, false)}
          >
            {block.title}
          </button>
        ))}
      </div>

      {/* As listas na mesma célula da grade: a escondida ocupa lugar, mas fica fora do Tab e do leitor. */}
      <div ref={boxRef} className={styles.panels}>
        {INFO.map((block, index) => {
          const off = index !== current;
          return (
            <div
              key={block.id}
              ref={(node) => {
                panelRefs.current[index] = node;
              }}
              id={`ft-panel-${block.id}`}
              role="tabpanel"
              aria-labelledby={`ft-tab-${block.id}`}
              tabIndex={0}
              className={styles.panel}
              data-off={off ? "" : undefined}
              data-leaving={index === leaving ? "" : undefined}
              inert={off}
            >
              <dl
                className={styles.rows}
                style={{ "--ft-half": Math.ceil(block.rows.length / 2) } as CSSProperties}
              >
                {block.rows.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
