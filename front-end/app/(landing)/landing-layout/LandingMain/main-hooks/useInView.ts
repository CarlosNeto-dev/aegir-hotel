"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/* Quantos degraus entre 0 e o limite: o observador avisa a cada um. */
const STEPS = 20;

/*
 * Avisa uma vez quando o elemento entra na tela: quando `threshold` dele já
 * aparece, ou quando ele já cobre `threshold` da altura da tela. A segunda
 * regra vale para as seções com cena presa, mais altas que várias telas: a
 * fração delas que cabe na tela nunca chega ao limite.
 */
export function useInView<Target extends HTMLElement>(
  threshold = 0.2,
): { ref: RefObject<Target | null>; inView: boolean } {
  const ref = useRef<Target>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const cover = entry.intersectionRect.height / window.innerHeight;
        if (entry.intersectionRatio < threshold && cover < threshold) return;
        setInView(true);
        observer.disconnect();
      },
      { threshold: Array.from({ length: STEPS + 1 }, (_, step) => (step / STEPS) * threshold) },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}
