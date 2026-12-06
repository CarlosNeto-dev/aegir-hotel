import { useId, type ReactNode, type Ref } from "react";
import { guestFacts, type SuiteView, type SuiteViewPhoto } from "@/app/_shared/lib/data/suite-details";
import styles from "./BookingSection.module.scss";

type BookingSectionProps = {
  ref?: Ref<HTMLElement>;
  suite: SuiteView;
  photo: SuiteViewPhoto;
  index: number;
  /* Os painéis de detalhe que moram nesta seção, no canto de cima. */
  panels?: ReactNode;
};

/* A etiqueta acima do título: no hero, o tipo de terraço; nas outras, o ambiente da foto. */
function tagText(suite: SuiteView, photo: SuiteViewPhoto, index: number): string {
  if (index > 0) return `${String(index + 1).padStart(2, "0")} · ${photo.room}`;

  const { details } = suite;
  return [details?.kicker, details?.adultsOnly ? "Só adultos" : null].filter(Boolean).join(" · ");
}

/*
 * Uma foto de tela cheia com o nome da suíte por cima. O hero leva o h1 e os
 * três primeiros fatos (área, hóspedes, cama...); as outras seções repetem o
 * nome num h2 e mostram a legenda da foto. Como a legenda aparece em texto, a
 * foto delas fica com alt vazio; no hero, a legenda vira o alt.
 */
export default function BookingSection({ ref, suite, photo, index, panels }: BookingSectionProps) {
  const titleId = useId();
  const hero = index === 0;
  const tag = tagText(suite, photo, index);
  const Title = hero ? "h1" : "h2";

  return (
    <section
      ref={ref}
      className={styles.root}
      data-index={index}
      data-shade={hero ? "hero" : index % 2 === 1 ? "side" : "corner"}
      aria-labelledby={titleId}
    >
      <img
        className={styles.photo}
        src={photo.src}
        alt={hero ? photo.caption : ""}
        loading={hero ? "eager" : "lazy"}
        fetchPriority={hero ? "high" : "auto"}
        decoding="async"
      />
      <div className={styles.shade} />

      <div className={styles.head}>
        {tag && <p className={styles.tag}>{tag}</p>}
        <Title id={titleId} className={styles.title}>
          {suite.name}
        </Title>

        {hero ? (
          <dl className={styles.facts}>
            {guestFacts(suite.details, suite.capacity)
              .slice(0, 3)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        ) : (
          photo.caption && <p className={styles.lead}>{photo.caption}</p>
        )}
      </div>

      {panels && <div className={styles.panels}>{panels}</div>}
    </section>
  );
}
