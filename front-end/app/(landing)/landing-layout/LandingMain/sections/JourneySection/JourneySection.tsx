import FactList from "@/app/_shared/catalog/FactList/FactList";
import { JOURNEY_PLACES } from "@/app/_shared/lib/data/places";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import { twoDigits } from "@/app/_shared/lib/two-digits";
import VanishText from "@/app/_shared/text/VanishText/VanishText";
import { photoOnLeft } from "@/app/(landing)/landing-layout/LandingMain/sections/OpeningSection/story-layout";
import styles from "./JourneySection.module.scss";

/*
 * Os lugares do percurso. Na cena, a foto de cada um é a da roda, que voa
 * até o lado do texto; no modo parado (movimento reduzido) não há roda, então
 * cada lugar mostra a própria foto. Ela está sempre no HTML e o CSS decide
 * (media query), para o servidor já mandar o layout certo.
 */
export default function JourneySection() {
  return (
    <div id="percurso" className={styles.root}>
      {JOURNEY_PLACES.map((place, index) => {
        /* A foto 0 da roda é a do hotel (RING_PLACES): o lugar `index` é a foto seguinte. */
        const ringIndex = index + 1;

        return (
          <article
            key={place.id}
            className={styles.place}
            data-place={ringIndex}
            data-photo={photoOnLeft(ringIndex) ? "left" : "right"}
            aria-label={place.title}
          >
            <PhotoFragment
              className={styles.photo}
              photo={place.photo}
              shard={place.shard}
              alt=""
              sizes="(min-width: 900px) 40vw, 92vw"
            />
            <div className={styles.content} data-place-text>
              <span className={styles.kicker} data-reveal>
                {twoDigits(index + 1)} · {place.kicker}
              </span>
              {place.headline && (
                <VanishText
                  as="h2"
                  className={styles.title}
                  parts={[place.headline[0], { accent: place.headline[1] }]}
                />
              )}
              <p className={styles.summary} data-reveal>
                {place.summary}
              </p>
              <p className={styles.description} data-reveal>
                {place.description}
              </p>
              <div className={styles.facts} data-reveal>
                <FactList facts={place.facts} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
