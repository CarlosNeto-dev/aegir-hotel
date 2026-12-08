"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import styles from "./CustomCursor.module.scss";

/* Um ponto na tela, em px. */
type Point = { x: number; y: number };

/* Só um mouse de verdade ganha o cursor desenhado; no toque e na TV não há o que seguir. */
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/* Quantos pontos tem o rastro (a forma "trail"). */
const TRAIL_LENGTH = 10;

/* Quanto do caminho o anel que segue anda por quadro: ele chega atrasado, de propósito. */
const EASE = 0.22;

/* Sobre estes elementos o cursor ganha data-hover. */
const INTERACTIVE =
  "a, button, label, input, select, textarea, summary, [role='button']";

/* Põe a peça no ponto pelo transform, sem mexer no layout. */
function place(element: HTMLElement | null, point: Point) {
  if (element) {
    element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
  }
}

/*
 * O cursor desenhado dos Ajustes: o ponto no lugar exato, um anel que segue
 * atrasado e, na forma "trail", um rastro. Só existe com mouse e quando a
 * forma não é "system". O cursor do sistema só some (pelo _settings.scss)
 * quando o desenhado começa, com a marca data-cursor-drawn no <html>.
 */
export default function CustomCursor() {
  const { settings } = useSettings();
  const finePointer = useMediaQuery(FINE_POINTER);
  const rootRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLSpanElement>(null);
  const pointerRef = useRef<HTMLSpanElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const shape = settings.cursor;
  const active = finePointer && shape !== "system";

  useEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return;

    const target = { x: -100, y: -100 };
    const follow = { ...target };
    const history = Array.from({ length: TRAIL_LENGTH }, () => ({
      ...target,
    }));
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      target.x = event.clientX;
      target.y = event.clientY;
      if (!root.hasAttribute("data-visible")) {
        follow.x = target.x;
        follow.y = target.y;
        history.forEach((point) => Object.assign(point, target));
        root.setAttribute("data-visible", "");
      }
      const element = event.target instanceof Element ? event.target : null;
      root.toggleAttribute("data-hover", !!element?.closest(INTERACTIVE));
    };

    const hide = () => {
      root.removeAttribute("data-visible");
    };

    const press = () => {
      root.setAttribute("data-pressed", "");
    };

    const release = () => {
      root.removeAttribute("data-pressed");
    };

    const tick = () => {
      const ease = lessMotion.matches ? 1 : EASE;
      follow.x += (target.x - follow.x) * ease;
      follow.y += (target.y - follow.y) * ease;
      history.pop();
      history.unshift({ ...target });

      place(followerRef.current, follow);
      place(pointerRef.current, target);
      trailRefs.current.forEach((element, index) =>
        place(element, history[index]),
      );

      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("blur", hide);
    document.documentElement.addEventListener("mouseleave", hide);
    frame = requestAnimationFrame(tick);
    document.documentElement.setAttribute("data-cursor-drawn", "");

    return () => {
      document.documentElement.removeAttribute("data-cursor-drawn");
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("blur", hide);
      document.documentElement.removeEventListener("mouseleave", hide);
    };
  }, [active, shape]);

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-shape={shape}
      aria-hidden="true"
    >
      {shape === "trail" &&
        Array.from({ length: TRAIL_LENGTH }, (_, index) => (
          <span
            key={index}
            ref={(element) => {
              trailRefs.current[index] = element;
            }}
            className={styles.trail}
            style={{ "--step": index } as CSSProperties}
          >
            <span className={styles.trailDot} />
          </span>
        ))}

      <span ref={followerRef} className={styles.follower}>
        <span className={styles.ring} />
      </span>

      <span ref={pointerRef} className={styles.pointer}>
        <span className={styles.mark} />
      </span>
    </div>
  );
}
