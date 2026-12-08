import type { CSSProperties } from "react";
import styles from "./IslandRose.module.scss";

/*
 * A rosa dos ventos do mapa (decorativa). Oito rumos: os quatro principais
 * mais longos, os colaterais mais curtos, cada um com um lado cheio e um
 * vazado; um anel com marcas finas. O desenho vai de -50 a 50; os nomes são
 * texto HTML em volta (nítidos em qualquer tamanho).
 */

/* Um rumo: o nome, o ângulo a partir do norte (sentido horário) e se é principal. */
type Point = { name: string; angle: number; main: boolean };

const POINTS: readonly Point[] = [
  { name: "N", angle: 0, main: true },
  { name: "NE", angle: 45, main: false },
  { name: "L", angle: 90, main: true },
  { name: "SE", angle: 135, main: false },
  { name: "S", angle: 180, main: true },
  { name: "SO", angle: 225, main: false },
  { name: "O", angle: 270, main: true },
  { name: "NO", angle: 315, main: false },
];

/* Duas casas decimais nas coordenadas do desenho. */
function fix(value: number): number {
  return Math.round(value * 100) / 100;
}

/* As duas metades de um rumo: o triângulo cheio e o contorno. */
function ray(angle: number, length: number, width: number) {
  const r = (angle * Math.PI) / 180;
  const at = (x: number, y: number) => `${fix(x * Math.cos(r) - y * Math.sin(r))} ${fix(x * Math.sin(r) + y * Math.cos(r))}`;
  const tip = at(0, -length);
  return {
    fill: `M0 0L${tip}L${at(width, -width)}Z`,
    line: `M0 0L${at(-width, -width)}L${tip}L${at(width, -width)}Z`,
  };
}

/* As marcas do anel: 32 rumos, menos os 8 que já têm raio. */
const TICKS = Array.from({ length: 32 }, (_, i) => i)
  .filter((i) => i % 4 !== 0)
  .map((i) => {
    const a = (i * 11.25 * Math.PI) / 180;
    const r0 = i % 2 ? 46 : 44.5;
    return { i, x1: fix(Math.sin(a) * r0), y1: fix(-Math.cos(a) * r0), x2: fix(Math.sin(a) * 48), y2: fix(-Math.cos(a) * 48) };
  });

/*
 * Os raios, colaterais primeiro: no SVG o que vem depois fica por cima, então
 * os quatro principais cobrem os curtos.
 */
const RAYS = [...POINTS.filter((p) => !p.main), ...POINTS.filter((p) => p.main)].map((point) => ({
  ...point,
  ...(point.main ? ray(point.angle, 30, 4.2) : ray(point.angle, 19, 3)),
}));

export default function IslandRose() {
  return (
    <span className={styles.root} aria-hidden="true" data-il-rose="">
      <svg viewBox="-50 -50 100 100" focusable="false">
        <circle className={styles.ring} r="48" />
        <circle className={`${styles.ring} ${styles.inner}`} r="30" />
        {TICKS.map((tick) => (
          <line key={tick.i} className={styles.tick} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />
        ))}
        {RAYS.map((item) => (
          <g key={item.name} className={item.name === "N" ? styles.north : undefined}>
            <path className={`${styles.ray} ${styles.rayFill}`} d={item.fill} />
            <path className={styles.ray} d={item.line} />
          </g>
        ))}
        <circle className={styles.ring} r="1.6" />
      </svg>
      {POINTS.map((point) => {
        const a = (point.angle * Math.PI) / 180;
        const r = point.main ? 39 : 36.5;
        return (
          <span
            key={point.name}
            className={styles.label}
            data-main={point.main ? "" : undefined}
            data-north={point.name === "N" ? "" : undefined}
            style={{ left: `${fix(50 + Math.sin(a) * r)}%`, top: `${fix(50 - Math.cos(a) * r)}%` } as CSSProperties}
          >
            {point.name}
          </span>
        );
      })}
    </span>
  );
}
