"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { clockText, milosNow, sunTimes } from "@/app/_shared/lib/sun";
import styles from "./MilosClock.module.scss";

const SECOND = 1_000;
const DAY_MINUTES = 24 * 60;

/* Perto disso de uma ponta, a hora do sol encostaria no "00h" ou no "24h": a ponta sai. */
const EDGE_ROOM = 0.18 * DAY_MINUTES;

/* Um ponto da linha (minutos do dia) como porcentagem da largura. */
function at(minutes: number): string {
  return `${(minutes / DAY_MINUTES) * 100}%`;
}

/* O dia seguinte a um AAAA-MM-DD, sem passar pelo fuso do navegador. */
function nextDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

/*
 * "Milos agora": a hora do hotel e uma linha do dia, de 00h a 24h, com o
 * trecho de luz (nascer → pôr), a parte dele que já passou acesa e um ponto
 * no agora. Só anda com o painel aberto. O leitor de tela ouve uma frase; o
 * desenho fica oculto.
 *
 * Olha o relógio a cada segundo, mas só redesenha quando o minuto muda. Um
 * timer de 60 s escorregaria: depois de o computador dormir, ou com a aba
 * estrangulada, a tela ficaria até um minuto atrasada. Ao abrir, o relógio
 * volta logo para a hora de agora. Depois do pôr, o próximo nascer é o de
 * amanhã.
 */
export default function MilosClock({ active }: { active: boolean }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active) return;

    const minuteOf = (date: Date) => Math.floor(date.getTime() / 60_000);
    const tick = () => setNow((shown) => (minuteOf(shown) === minuteOf(new Date()) ? shown : new Date()));

    tick();
    const interval = setInterval(tick, SECOND);
    return () => clearInterval(interval);
  }, [active]);

  const { day, minutes, dayLabel } = milosNow(now);
  const { sunrise, sunset } = sunTimes(day);
  const daylight = minutes >= sunrise && minutes < sunset;
  const nextSunrise = minutes >= sunset ? sunTimes(nextDay(day)).sunrise : sunrise;
  const time = clockText(minutes);
  const sun = daylight ? `luz até ${clockText(sunset)}` : `o sol nasce às ${clockText(nextSunrise)}`;
  const spoken = daylight
    ? `Em Milos são ${time}. O sol se põe às ${clockText(sunset)}.`
    : `Em Milos são ${time}. O sol nasce às ${clockText(nextSunrise)}.`;

  const lit = Math.min(Math.max(minutes, sunrise), sunset) - sunrise;
  const line = {
    "--sunrise": at(sunrise),
    "--daylight": at(sunset - sunrise),
    "--lit": at(lit),
    "--now": at(minutes),
  } as CSSProperties;

  return (
    <div className={styles.root}>
      <span className={styles.spoken}>{spoken}</span>

      <div className={styles.face} aria-hidden="true">
        <div className={styles.top}>
          <div>
            <p className={styles.label}>Milos agora</p>
            <p className={styles.clock}>{time}</p>
          </div>
          <p className={styles.when}>
            <span>{dayLabel}</span>
            <span className={styles.sun}>{sun}</span>
          </p>
        </div>

        <div className={styles.track} style={line}>
          <span className={styles.base} />
          <span className={styles.daylit} />
          <span className={styles.done} />
          <span className={styles.now} />
          <span className={`${styles.tick} ${styles.nowTick}`}>agora</span>
          {sunrise > EDGE_ROOM && <span className={`${styles.tick} ${styles.start}`}>00h</span>}
          <span className={`${styles.tick} ${styles.sunrise}`}>{clockText(sunrise)}</span>
          <span className={`${styles.tick} ${styles.sunset}`}>{clockText(sunset)}</span>
          {sunset < DAY_MINUTES - EDGE_ROOM && <span className={`${styles.tick} ${styles.end}`}>24h</span>}
        </div>
      </div>
    </div>
  );
}
