import { POLICIES, STAY } from "@/app/_shared/lib/data/hotel-info";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import styles from "./PanelContent.module.scss";

/* Os dois conteúdos longos da página: o que a suíte tem e o percurso com as regras. */
export type PanelId = "amenities" | "rules";

type PanelContentProps = {
  id: PanelId;
  suite: SuiteView;
};

/* O ambiente que o percurso destaca: é ali que a reserva acontece. */
const HIGHLIGHT_ROOM = "Quarto";

/*
 * Tudo o que a suíte tem: primeiro o que o front sabe dela (detalhes),
 * depois as amenidades da API. Uma suíte sem detalhes mostra só a API. O
 * Set tira o que as duas fontes dizem com as mesmas palavras.
 */
export function amenityItems(suite: SuiteView): string[] {
  return [...new Set([...(suite.details?.features ?? []), ...suite.amenities.map(({ name }) => name)])];
}

/* O conteúdo de "O que a suíte tem": uma lista em duas colunas. */
function Amenities({ suite }: { suite: SuiteView }) {
  return (
    <ul className={styles.amenities}>
      {amenityItems(suite).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/*
 * O conteúdo de "Percurso e regras": a ordem dos ambientes numa linha só;
 * embaixo, a tecnologia e as regras do hotel, lado a lado. As regras vêm
 * de hotel-info.ts, a mesma fonte do rodapé, nunca digitadas de novo.
 */
function Rules({ suite }: { suite: SuiteView }) {
  const { details } = suite;
  const sequence = details?.sequence ?? [];
  const tech = details?.tech ?? [];

  return (
    <div className={styles.rules}>
      {sequence.length > 0 && (
        <div className={styles.wide}>
          <h4 className={styles.subtitle}>Percurso</h4>
          <ol className={styles.sequence}>
            {sequence.map((step) => (
              <li key={step} data-on={step === HIGHLIGHT_ROOM || undefined}>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {tech.length > 0 && (
        <div>
          <h4 className={styles.subtitle}>Tecnologia</h4>
          <ul className={styles.notes}>
            {tech.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h4 className={styles.subtitle}>Para saber</h4>
        <dl className={styles.facts}>
          {[...STAY, ...POLICIES].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/* Escolhe o conteúdo pelo painel. */
export default function PanelContent({ id, suite }: PanelContentProps) {
  return id === "amenities" ? <Amenities suite={suite} /> : <Rules suite={suite} />;
}
