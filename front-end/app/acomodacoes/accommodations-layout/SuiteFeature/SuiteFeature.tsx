"use client";

import { getImageProps } from "next/image";
import { useEffect, useReducer, useRef, type AnimationEvent, type CSSProperties } from "react";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import { shardPath } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import SuiteText from "@/app/acomodacoes/accommodations-layout/SuiteText/SuiteText";
import { photoLayers } from "./photo-layers";
import styles from "./SuiteFeature.module.scss";

type SuiteFeatureProps = {
  suites: readonly SuiteView[];
  active: number;
};

/* Os tamanhos da foto grande: meia tela do lado do texto, a tela toda no celular. */
const PHOTO_SIZES = "(min-width: 1100px) 60vw, 100vw";

/* O id do nome da suíte ativa, que dá o nome da seção. */
const NAME_ID = "suite-feature-name";

/* O src, o srcSet e o sizes que o next/image daria para esta foto. */
function photoProps(src: string): ReturnType<typeof getImageProps>["props"] {
  return getImageProps({ src, alt: "", fill: true, sizes: PHOTO_SIZES }).props;
}

/*
 * Carrega e decodifica a foto antes de ela entrar, com o mesmo srcSet do
 * <img> da página, para o navegador reaproveitar o arquivo. Se der erro,
 * ou se o navegador não tiver decode(), entra assim mesmo: melhor a foto
 * quebrada do que a suíte errada.
 */
async function decodePhoto(src: string): Promise<void> {
  const props = photoProps(src);
  const image = new Image();
  if (props.sizes) image.sizes = props.sizes;
  if (props.srcSet) image.srcset = props.srcSet;
  image.src = props.src;
  if (typeof image.decode !== "function") return;
  await image.decode().catch(() => undefined);
}

/*
 * O destaque: a foto grande e o texto da suíte ativa, na mesma ordem.
 * - Foto: a nova só entra depois de decodificada. A de baixo sai primeiro
 *   (o mesmo tempo da saída do texto, --swap-delay), e só então a nova
 *   dissolve e assenta: nunca uma entrando enquanto a outra ainda sai. Uma
 *   troca de foto por vez: cliques no meio dela só guardam o último destino
 *   (photo-layers.ts), que entra quando a atual assenta.
 * - Cada camada leva o recorte (--shard) da sua suíte. O recorte nunca anima
 *   (um clip-path animando junto com a foto assentando deixava lascas da foto
 *   escaparem pela borda).
 * - Texto: um SuiteText por suíte, empilhados no mesmo lugar; só o ativo
 *   aparece, e a pilha tem a altura do maior texto, então nada se move ao
 *   trocar.
 */
export default function SuiteFeature({ suites, active }: SuiteFeatureProps) {
  const suite = suites[active];
  const src = suite.photoUrl;
  const shard = shardPath(suite.details?.shard ?? shardFor(active));
  const [{ layers }, dispatch] = useReducer(photoLayers, null, () => ({
    layers: [{ id: 0, src, shard, fresh: false }],
    pending: null,
  }));
  const requestRef = useRef(0);

  useEffect(() => {
    const request = ++requestRef.current;

    decodePhoto(src).then(() => {
      if (request !== requestRef.current) return;
      dispatch({ type: "decoded", layer: { id: request, src, shard, fresh: true } });
    });
  }, [src, shard]);

  /* A legenda da foto (a mesma da página da suíte); só a camada de cima a diz, as de baixo estão saindo. */
  function captionOf(photo: string): string {
    for (const view of suites) {
      const found = view.photos.find((item) => item.src === photo);
      if (found) return found.caption;
    }
    return "";
  }

  /* A camada nova terminou de assentar (e não uma animação de dentro dela). */
  function settle(event: AnimationEvent<HTMLDivElement>, id: number) {
    if (event.animationName.includes("photo-settle")) dispatch({ type: "settled", id });
  }

  return (
    <section className={styles.root} aria-labelledby={NAME_ID}>
      <div className={styles.photo}>
        {layers.map((layer, index) => {
          const image = photoProps(layer.src);
          const top = index === layers.length - 1;
          return (
            <div
              key={layer.id}
              className={styles.layer}
              style={{ "--shard": layer.shard } as CSSProperties}
              data-fresh={layer.fresh || undefined}
              onAnimationEnd={layer.fresh ? (event) => settle(event, layer.id) : undefined}
            >
              <img
                className={styles.image}
                src={image.src}
                srcSet={image.srcSet}
                sizes={image.sizes}
                alt={top ? captionOf(layer.src) : ""}
                decoding="async"
                fetchPriority={layer.id === 0 ? "high" : undefined}
              />
            </div>
          );
        })}
      </div>

      <div className={styles.stack}>
        {suites.map((view, index) => (
          <SuiteText key={view.code} view={view} on={index === active} nameId={index === active ? NAME_ID : undefined} />
        ))}
      </div>
    </section>
  );
}