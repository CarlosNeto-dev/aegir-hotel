import { guestFacts, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import styles from "./SuiteFacts.module.scss";

/* Os fatos da suíte (área, hóspedes, cama...), na ordem de guestFacts. */
export default function SuiteFacts({ suite }: { suite: SuiteView }) {
  return (
    <dl className={styles.facts}>
      {guestFacts(suite.details, suite.capacity).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
