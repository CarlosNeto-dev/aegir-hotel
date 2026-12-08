"use client";

import { useEffect, useRef } from "react";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import styles from "./TouchEffect.module.scss";

/* Quanto tempo a marca de um toque fica na página antes de ser removida. */
const LIFETIME_MS = 900;

/*
 * O efeito de toque dos Ajustes: cada toque na tela deixa uma marca no ponto
 * tocado. Só reage a dedo (pointerType "touch"), e some com a forma "none".
 */
export default function TouchEffect() {
  const { settings } = useSettings();
  const shape = settings.touch;
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (shape === "none" || !root) return;

    const handleDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      const mark = document.createElement("span");
      mark.className = styles.mark;
      mark.style.left = `${event.clientX}px`;
      mark.style.top = `${event.clientY}px`;
      root.appendChild(mark);
      window.setTimeout(() => mark.remove(), LIFETIME_MS);
    };

    window.addEventListener("pointerdown", handleDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handleDown);
  }, [shape]);

  if (shape === "none") return null;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-shape={shape}
      aria-hidden="true"
    />
  );
}
