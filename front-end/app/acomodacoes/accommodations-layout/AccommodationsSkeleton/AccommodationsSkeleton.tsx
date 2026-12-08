import styles from "./AccommodationsSkeleton.module.scss";

/* Quantas fotos o trilho falso mostra: o bastante para encher a linha. */
const RAIL_ITEMS = 4;

/*
 * O lugar do catálogo enquanto ele não chega: as mesmas caixas da página
 * pronta (a foto em destaque, o texto ao lado ou embaixo e o trilho com as
 * fotos), em tons neutros e um brilho leve. Sem isso a página era uma linha
 * de texto e depois aparecia inteira de uma vez. É decorativo (aria-hidden):
 * quem avisa que está carregando é o status do CatalogStatus.
 */
export default function AccommodationsSkeleton() {
  return (
    <div className={styles.root} aria-hidden="true" data-skeleton="">
      <div className={styles.feature}>
        <span className={styles.photo} />
        <span className={styles.text}>
          <span className={styles.kicker} />
          <span className={styles.title} />
          <span className={styles.line} />
          <span className={styles.line} />
          <span className={styles.lineShort} />
          <span className={styles.button} />
        </span>
      </div>

      <div className={styles.rail}>
        <span className={styles.meta}>
          <span className={styles.count} />
          <span className={styles.rule} />
          <span className={styles.arrow} />
          <span className={styles.arrow} />
        </span>
        <span className={styles.list}>
          {Array.from({ length: RAIL_ITEMS }, (_, index) => (
            <span key={index} className={styles.thumb} />
          ))}
        </span>
      </div>
    </div>
  );
}
