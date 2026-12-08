import type { CSSProperties } from "react";
import { ISLAND } from "@/app/_shared/lib/data/island";
import { photoSrc } from "@/app/_shared/lib/data/photo-paths";
import { MINI } from "@/app/(landing)/landing-tv/TvIsland/tv-island";
import styles from "./IslandMini.module.scss";

/*
 * O cartão de "A ilha" no arco da TV: em vez de uma foto, o próprio mapa de
 * relevo, com a ilha inteira, o hotel e um ponto por lugar. É o que faz esse
 * capítulo se destacar dos outros já no início. Só desenho: o nome do
 * cartão vem do botão (TvArc).
 */
export default function IslandMini() {
  return (
    <span className={styles.root} aria-hidden="true">
      <span className={styles.box} style={{ aspectRatio: MINI.aspect }}>
        <img className={styles.map} src={photoSrc(ISLAND.map.light)} alt="" draggable={false} style={MINI.image} />
        <img
          className={`${styles.map} ${styles.dark}`}
          src={photoSrc(ISLAND.map.dark)}
          alt=""
          draggable={false}
          style={MINI.image}
        />
        {MINI.spots.map((spot, index) => (
          <span key={index} className={styles.spot} style={spot as CSSProperties} />
        ))}
        <span className={styles.hotel} style={MINI.hotel} />
      </span>
    </span>
  );
}
