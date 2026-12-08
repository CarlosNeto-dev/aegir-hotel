import type { ReactNode } from "react";
import type { ProfileIconId } from "@/app/_shared/auth/profile-catalog";
import styles from "./ProfileIcon.module.scss";

type ProfileIconProps = {
  id: ProfileIconId;
  className?: string;
};

/* Uma folha da oliveira, no ponto e no ângulo do ramo. */
function Leaf({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${angle})`}
      d="M0 0c2.6-2.6 7-2.6 9.5 0-2.5 2.6-6.9 2.6-9.5 0z"
    />
  );
}

/* As estrelas de uma constelação: pontos cheios, de tamanhos diferentes. */
function Stars({ points }: { points: readonly (readonly [number, number, number?])[] }) {
  return (
    <>
      {points.map(([x, y, r = 1.4]) => (
        <circle key={`${x}-${y}`} className={styles.fill} cx={x} cy={y} r={r} />
      ))}
    </>
  );
}

/*
 * Os desenhos, numa grade de 48. Traço único: uma linha de 1,5 px, a mesma
 * dos ícones do site, que não engrossa quando o círculo cresce
 * (vector-effect no SCSS). Céu de Milos: pontos e linhas finas.
 */
const DRAWINGS: Record<ProfileIconId, ReactNode> = {
  serpent: (
    <>
      <path d="M34.34 15.32A13.5 13.5 0 1 1 23.53 10.51L26.08 12.18 23.63 13.51A10.5 10.5 0 1 0 32.04 17.25" />
      <path d="M34.34 15.32Q33.18 10.89 26.47 10.02L29.07 13.12 25.7 14.35Q29.16 16.63 32.04 17.25" />
      <path className={styles.dot} d="M32.2 13.6h0M36 27h0M27.5 36h0M15 32h0M13 21h0" />
    </>
  ),
  wave: (
    <>
      <path d="M8 20c4 0 5-5 9-5s5 5 8 5 5-5 8-5 5 5 7 5" />
      <path d="M8 27c4 0 5-5 9-5s5 5 8 5 5-5 8-5 5 5 7 5" />
      <path d="M12 34c3 0 4-3 6-3s4 3 6 3 4-3 6-3 4 3 6 3" />
    </>
  ),
  sunset: (
    <>
      <path d="M15 29a9 9 0 0 1 18 0" />
      <path d="M9 29h30M13 34h22M18 39h12M24 12v3M14 16.5l2 2M34 16.5l-2 2M9.5 23.5h3M35.5 23.5h3" />
    </>
  ),
  moon: (
    <>
      <path d="M28 11A13 13 0 1 0 37 31.5A11.2 11.2 0 0 1 28 11Z" />
      <path className={styles.dot} d="M36 13.5h0M39.5 20h0" />
    </>
  ),
  octopus: (
    <>
      <path d="M15 25a9 9 0 0 1 18 0" />
      <path d="M15 25c0 5-2 7-5 9M19.5 26c0 5-1 8-3.5 11M24 26.5v11M28.5 26c0 5 1 8 3.5 11M33 25c0 5 2 7 5 9" />
      <path className={styles.dot} d="M20.5 21.5h0M27.5 21.5h0" />
    </>
  ),
  amphora: (
    <>
      <path d="M20.5 11h7M21.5 11v4.5C16.5 18 14 22.5 15 27.5c.8 4.5 4.5 7.5 9 9.5 4.5-2 8.2-5 9-9.5 1-5-1.5-9.5-6.5-12V11" />
      <path d="M21.5 16C16 14.5 11.5 17.5 13 22l2.5 1M26.5 16c5.5-1.5 10 1.5 8.5 6l-2.5 1" />
      <path d="M16.5 26h15M21.5 39.5h5" />
    </>
  ),
  olive: (
    <>
      <path d="M12 38C18 32 25 23 36 11" />
      <Leaf x={17} y={32.5} angle={-120} />
      <Leaf x={19.5} y={30} angle={5} />
      <Leaf x={24.5} y={24.5} angle={-125} />
      <Leaf x={26.5} y={22} angle={0} />
      <Leaf x={31} y={17} angle={-130} />
      <Leaf x={32.5} y={15} angle={-10} />
      <circle cx="14.5" cy="30" r="1.8" />
    </>
  ),
  sailboat: <path d="M24 9v25M24 11l11 20H24M22 15l-8 16h8M11 34h26l-4 5H15z" />,
  shell: (
    <>
      <path d="M24 38L11.5 24A13.5 13.5 0 0 1 36.5 24Z" />
      <path d="M24 38V15.6M24 38l-6.8-20.6M24 38l6.8-20.6M24 38L12.4 22.4M24 38l11.6-15.6M20.5 38.5l-2 2.5M27.5 38.5l2 2.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="24" cy="24" r="12" />
      <path d="M24 8l3 13 13 3-13 3-3 13-3-13-13-3 13-3z" />
    </>
  ),
  gulls: (
    <>
      <path d="M8 21c5-4.5 10.5-4.5 16 2 5.5-6.5 11-6.5 16-2" />
      <path d="M20 32c2.2-2 4.2-2 5.5.8 1.3-2.8 3.3-2.8 5.5-.8" />
    </>
  ),
  anchor: (
    <>
      <circle cx="24" cy="11.5" r="2.5" />
      <path d="M24 14v24M18 19h12M12 29c.5 5.5 5.5 9 12 9s11.5-3.5 12-9M12 29l-2.5 2.5M12 29l3 1.5M36 29l2.5 2.5M36 29l-3 1.5" />
    </>
  ),
  pleiades: (
    <Stars
      points={[
        [18, 16, 1.8],
        [25, 13, 1.4],
        [30, 19, 2],
        [22, 22, 1.2],
        [28, 27, 1.6],
        [17, 28, 1.3],
        [24, 33, 1.8],
      ]}
    />
  ),
  "north-star": (
    <>
      <path className={styles.thin} d="M24 10l2.2 11.8L38 24l-11.8 2.2L24 38l-2.2-11.8L10 24l11.8-2.2z" />
      <Stars
        points={[
          [13, 14, 1],
          [35, 35, 1],
          [36, 13, 0.8],
          [12, 34, 0.8],
        ]}
      />
    </>
  ),
  "great-bear": (
    <>
      <path className={styles.thin} d="M10 20L16 18L21 20L25 24L34 22L37 30L28 32L25 24" />
      <Stars
        points={[
          [10, 20],
          [16, 18],
          [21, 20],
          [25, 24],
          [34, 22],
          [37, 30],
          [28, 32],
        ]}
      />
    </>
  ),
  orion: (
    <>
      <path className={styles.thin} d="M16 12L21 23L24 24L27 25L32 13M21 23L15 36M27 25L33 35" />
      <Stars
        points={[
          [16, 12],
          [32, 13],
          [21, 23],
          [24, 24],
          [27, 25],
          [15, 36],
          [33, 35],
        ]}
      />
    </>
  ),
  serpens: (
    <>
      <path className={styles.thin} d="M11 33L16 27L22 25L27 28L32 25L35 19L38 14" />
      <Stars
        points={[
          [11, 33],
          [16, 27],
          [22, 25],
          [27, 28],
          [32, 25],
          [35, 19],
          [38, 14, 1.9],
        ]}
      />
    </>
  ),
  lighthouse: (
    <>
      <path className={styles.thin} d="M20 38h8M21 38l1.5-18h3L27 38M21 20h6M22 20v-3h4v3M24 17v-3" />
      <path
        className={`${styles.thin} ${styles.dashed}`}
        d="M28 15.5l9-3.5M28 18l9 3.5M20 15.5l-9-3.5M20 18l-9 3.5"
      />
    </>
  ),
  "moon-phases": (
    <>
      <circle className={styles.thin} cx="12" cy="24" r="3.2" />
      <circle className={styles.thin} cx="20" cy="24" r="3.2" />
      <path className={styles.fill} d="M20 20.8a3.2 3.2 0 0 1 0 6.4z" />
      <circle className={styles.fill} cx="28" cy="24" r="3.2" />
      <circle className={styles.thin} cx="36" cy="24" r="3.2" />
      <path className={styles.fill} d="M36 20.8a3.2 3.2 0 0 0 0 6.4z" />
    </>
  ),
  "sky-compass": (
    <>
      <circle className={`${styles.thin} ${styles.dotted}`} cx="24" cy="24" r="13" />
      <path className={styles.thin} d="M24 17l1.6 5.4L31 24l-5.4 1.6L24 31l-1.6-5.4L17 24l5.4-1.6z" />
      <Stars
        points={[
          [24, 8],
          [40, 24],
          [24, 40],
          [8, 24],
        ]}
      />
    </>
  ),
};

/*
 * O desenho de um ícone de perfil, sem o círculo: quem usa decide o fundo
 * (GuestAvatar, as opções do ProfilePicker). A cor é a do texto
 * (currentColor), então o tema claro e o escuro trocam sozinhos.
 */
export default function ProfileIcon({ id, className = "" }: ProfileIconProps) {
  return (
    <svg className={`${styles.root} ${className}`} viewBox="0 0 48 48" aria-hidden="true">
      {DRAWINGS[id]}
    </svg>
  );
}
