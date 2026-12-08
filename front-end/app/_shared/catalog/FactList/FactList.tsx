import type { Fact } from "@/app/_shared/lib/data/places";
import VanishText from "@/app/_shared/text/VanishText/VanishText";
import styles from "./FactList.module.scss";

type FactListProps = {
  facts: readonly Fact[];
  /* Rótulo e valor como VanishText: entram e somem como o texto em volta (a lista de acomodações). */
  vanish?: boolean;
};

/* Os fatos (rótulo e valor) numa lista de definições, uma linha por fato. */
export default function FactList({ facts, vanish = false }: FactListProps) {
  return (
    <dl className={styles.root}>
      {facts.map(([label, value]) => (
        <div key={label} className={styles.row}>
          <dt>{vanish ? <VanishText as="span" parts={[label]} /> : label}</dt>
          <dd>{vanish ? <VanishText as="span" parts={[value]} /> : value}</dd>
        </div>
      ))}
    </dl>
  );
}
