"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ARRIVAL, HOURS, STAY, type InfoRow } from "@/app/_shared/lib/data/hotel-info";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import styles from "./FooterInfo.module.scss";

/* Uma aba: o título dela e as linhas (rótulo e valor) da lista. */
type InfoBlock = { id: string; title: string; rows: readonly InfoRow[] };

/*
 * Uma troca pedida e ainda não animada: a lista que sai e as medidas de antes
 * da troca, que o efeito usa como ponto de partida.
 */
type Switch = { from: number; fromOpacity: number; enterOpacity: number; fromHeight: number };

/*
 * Uma lista por vez. Para voltar "Bom saber", acrescente
 * { id: "combinados", title: "Bom saber", rows: POLICIES }.
 */
const INFO: readonly InfoBlock[] = [
  { id: "estadia", title: "Estadia", rows: STAY },
  { id: "chegada", title: "Como chegar", rows: ARRIVAL },
  { id: "horarios", title: "Horários", rows: HOURS },
];

/* A velha sai em 135 ms; a nova entra de 90 a 315 ms. */
const SWITCH_MS = 300;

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

  /* Para as animações da troca em curso (a altura e as opacidades voltam ao CSS). */
  function stop() {
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    boxRef.current?.removeAttribute("data-resizing");
  }

  /*
   * Termina a troca: primeiro a lista velha sai do DOM, depois as animações
   * param. Na ordem contrária, cancelar devolvia opacidade 1 à lista velha e
   * a altura das duas à caixa, e o navegador pintava esse quadro antes do
   * React tirar a velha: o texto antigo piscava por cima do novo.
   */
  function end() {
    flushSync(() => setLeaving(-1));
    stop();
  }

  /* Quanto a lista aparece agora (0 quando está fora do layout). */
  function shown(index: number) {
    const panel = panelRefs.current[index];
    if (!panel) return 0;
    const style = getComputedStyle(panel);
    return style.display === "none" ? 0 : Number(style.opacity) || 0;
  }

  /*
   * Anima a troca que select() deixou em pending, logo depois de o React
   * mostrar a lista nova e antes da pintura.
   */
  useLayoutEffect(() => {
    const job = pending.current;
    pending.current = null;
    const box = boxRef.current;
    const old = job && panelRefs.current[job.from];
    const entering = panelRefs.current[current];
    if (!job || !box || !old || !entering) return;

    /*
     * A velha continua visível por cima (mesma célula da grade) e some; a nova
     * entra. Se a nova ainda estava à vista (voltaram para ela no meio da
     * troca), ela sobe dali, sem esperar.
     */
    const animations = [
      old.animate([{ opacity: job.fromOpacity }, { opacity: 0 }], {
        duration: SWITCH_MS * 0.45,
        easing: "cubic-bezier(0.55, 0, 1, 0.45)",
        fill: "forwards",
      }),
      entering.animate([{ opacity: job.enterOpacity }, { opacity: 1 }], {
        duration: SWITCH_MS * 0.75,
        delay: job.enterOpacity > 0 ? 0 : SWITCH_MS * 0.3,
        easing: "cubic-bezier(0.33, 1, 0.68, 1)",
        fill: "backwards",
      }),
    ];
    /* A caixa vai da altura velha à nova junto com a troca. */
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
    running.current = animations;

    /*
     * A troca acaba quando a nova termina de entrar; sem quadros (aba em
     * segundo plano), pelo relógio.
     */
    const done = animations[1];
    const finish = () => {
      if (running.current[1] !== done) return;
      end();
    };
    done.finished.then(finish).catch(() => {
      /* Cancelada por outra troca: quem cancelou já arrumou. */
    });
    const timer = window.setTimeout(finish, SWITCH_MS * 1.2 + 200);
    return () => window.clearTimeout(timer);
  }, [current]);

  /* Desligaram as animações no meio de uma troca: termina já. */
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      if (motion.matches) end();
    };
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      stop();
    };
  }, []);

  /*
   * Escolhe a aba index (dá a volta nas pontas) e prepara a troca. As medidas
   * saem daqui, antes de o React trocar as listas; quem anima é o
   * useLayoutEffect.
   */
  function select(index: number, moveFocus: boolean) {
    const count = INFO.length;
    const next = ((index % count) + count) % count;
    if (moveFocus) tabRefs.current[next]?.focus();
    if (next === current) return;

    /* No meio de outra troca há duas listas à vista: sai a mais visível delas, e a outra some. */
    const from = [current, leaving]
      .filter((at) => at >= 0 && at !== next)
      .reduce((best, at) => (shown(at) > shown(best) ? at : best));
    const box = boxRef.current;
    const old = panelRefs.current[from];
    const animate = !!box && !!old && typeof box.animate === "function" && !prefersLessMotion();
    /* Medido antes de trocar: no meio de outra troca, as opacidades e a altura de agora. */
    pending.current = animate
      ? {
          from,
          fromOpacity: shown(from),
          enterOpacity: shown(next),
          fromHeight: box.getBoundingClientRect().height,
        }
      : null;
    stop();
    setLeaving(animate ? from : -1);
    setCurrent(next);
  }

  /* As setas, Home e End entre as abas (padrão WAI-ARIA de abas). */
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

      {/* As listas na mesma célula da grade; a escondida sai do layout, do Tab e do leitor. */}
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
