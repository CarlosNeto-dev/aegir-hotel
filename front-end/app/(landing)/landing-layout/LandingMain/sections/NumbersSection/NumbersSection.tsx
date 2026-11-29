"use client";

import { useEffect, useState } from "react";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { useInView } from "../../main-hooks/useInView";
import styles from "./NumbersSection.module.scss";

const NUMBERS = [
  { value: 8, label: "andares no bloco dos fundos" },
  { value: 48, suffix: " km", label: "do aeroporto de Salvador" },
  { value: 82, label: "metros de frente para a praia" },
  { value: 24, suffix: " m", label: "de piscina de borda infinita" },
  { value: 3, label: "tipos de suíte" },
] as const;

const DURATION_MS = 1400;

/*
 * A fração do valor final que aparece (de 0 a 1). Começa em 1: o servidor
 * manda os números certos, e sem JavaScript eles continuam certos. No
 * navegador, se puder animar, volta a 0 antes da seção aparecer e conta até
 * o final quando ela entra na tela.
 */
function useCountUp(running: boolean) {
  const [amount, setAmount] = useState(1);

  useEffect(() => {
    if (!prefersLessMotion()) setAmount(0);
  }, []);

  useEffect(() => {
    if (!running) return;
    if (prefersLessMotion()) {
      setAmount(1);
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const linear = Math.min(1, (now - start) / DURATION_MS);
      setAmount(1 - Math.pow(1 - linear, 3));
      if (linear < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  return amount;
}

export default function NumbersSection() {
  const { ref, inView } = useInView<HTMLElement>(0.4);
  const amount = useCountUp(inView);

  return (
    <section ref={ref} className={styles.root} aria-label="O hotel em números">
      <ul className={styles.list}>
        {NUMBERS.map((item) => (
          <li key={item.label} className={styles.item}>
            <b className={styles.value}>
              {/* aria-label é proibido num <b>: o leitor ouve o valor final, e não a contagem. */}
              <span aria-hidden="true">
                {Math.round(item.value * amount)}
                {"suffix" in item ? item.suffix : ""}
              </span>
              <span className={styles.srOnly}>
                {item.value}
                {"suffix" in item ? item.suffix : ""}
              </span>
            </b>
            <span className={styles.label}>{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
