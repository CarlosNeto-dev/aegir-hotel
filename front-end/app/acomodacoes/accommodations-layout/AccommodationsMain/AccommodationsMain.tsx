"use client";

import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { formatPrice } from "@/app/_shared/lib/data/places";
import styles from "./AccommodationsMain.module.scss";

const TEXT = {
  title: "Acomodações",
  loading: "Carregando as acomodações…",
  empty: "Nenhum tipo de acomodação cadastrado.",
  error: "Não foi possível carregar as acomodações.",
  retry: "Tentar novamente",
} as const;

/*
 * O que a região "status" anuncia. Ela fica sempre no HTML, mesmo vazia,
 * porque um leitor de tela só anuncia mudanças numa região que já existia.
 */
function statusText(loading: boolean, data: AccommodationType[] | null): string {
  if (loading) return TEXT.loading;
  if (data && data.length === 0) return TEXT.empty;
  return "";
}

/* Um cartão por tipo de acomodação. A foto já vem pronta da API (foto_url). */
function AccommodationCard({ type }: { type: AccommodationType }) {
  return (
    <article className={styles.card}>
      <img
        className={styles.photo}
        src={type.photoUrl}
        alt=""
        loading="lazy"
        decoding="async"
      />

      <div className={styles.body}>
        <h2 className={styles.name}>{type.name}</h2>
        <p className={styles.price}>{formatPrice(type.nightlyRate)} por noite</p>
        <p className={styles.description}>{type.description}</p>
        <p className={styles.capacity}>Até {type.capacity} hóspedes</p>

        {type.amenities.length > 0 && (
          <ul className={styles.amenities} aria-label={`Amenidades de ${type.name}`}>
            {type.amenities.map((amenity) => (
              <li key={amenity.code}>{amenity.name}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export default function AccommodationsMain() {
  const { data, error, loading, retry } = useAccommodationTypes();
  const status = statusText(loading, data);

  return (
    <main id="conteudo" className={styles.root}>
      <h1 className={styles.title}>{TEXT.title}</h1>

      <p className={styles.status} role="status" data-empty={status === "" || undefined}>
        {status}
      </p>

      {error && (
        <div className={styles.error} role="alert">
          <p>{TEXT.error}</p>
          <button type="button" className={styles.retry} onClick={retry}>
            {TEXT.retry}
          </button>
        </div>
      )}

      {data && data.length > 0 && (
        <ul className={styles.list}>
          {data.map((type) => (
            <li key={type.id}>
              <AccommodationCard type={type} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
