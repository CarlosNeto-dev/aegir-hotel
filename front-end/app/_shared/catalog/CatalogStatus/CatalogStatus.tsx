import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import styles from "./CatalogStatus.module.scss";

type CatalogStatusProps = {
  catalog: AccommodationTypesResult;
  className?: string;
};

const TEXT = {
  loading: "Carregando as acomodações…",
  empty: "Nenhum tipo de acomodação cadastrado.",
  error: "Não foi possível carregar as acomodações.",
  retry: "Tentar novamente",
} as const;

/*
 * O que uma seção mostra quando o catálogo não tem tipos para desenhar:
 * carregando, vazio ou erro com "Tentar novamente". A região "status" fica
 * sempre no HTML, porque o leitor de tela só anuncia mudanças numa região
 * que já existia.
 */
export default function CatalogStatus({ catalog, className = "" }: CatalogStatusProps) {
  const { data, error, loading, retry } = catalog;
  const text = loading ? TEXT.loading : data?.length === 0 ? TEXT.empty : "";

  return (
    <div className={`${styles.root} ${className}`}>
      <p className={styles.text} role="status">
        {text}
      </p>

      {error && (
        <div className={styles.error} role="alert">
          <p>{TEXT.error}</p>
          <button type="button" className={styles.retry} onClick={retry}>
            {TEXT.retry}
          </button>
        </div>
      )}
    </div>
  );
}
