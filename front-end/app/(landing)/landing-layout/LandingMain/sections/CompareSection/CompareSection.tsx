"use client";

import Link from "next/link";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import { useInView } from "../../main-hooks/useInView";
import { shardFor } from "../../main-utils/catalog-shards";
import CatalogStatus from "../../main-utils/CatalogStatus/CatalogStatus";
import PhotoFragment from "../../main-utils/PhotoFragment/PhotoFragment";
import SectionHeading from "../../main-utils/SectionHeading/SectionHeading";
import { compareRows, YES, type CompareRow } from "./compare-rows";
import styles from "./CompareSection.module.scss";

type CompareSectionProps = {
  catalog: AccommodationTypesResult;
  /* Recebe o código do tipo de acomodação escolhido. */
  onChoose: (code: string) => void;
};

/* Um valor da comparação. O ✓ e o — ganham uma palavra para o leitor de tela. */
function CompareValue({ row, value }: { row: CompareRow; value: string }) {
  if (row.kind !== "check") return value;

  return (
    <>
      <span aria-hidden="true">{value}</span>
      <span className={styles.sr}>{value === YES ? "sim" : "não"}</span>
    </>
  );
}

export default function CompareSection({ catalog, onChoose }: CompareSectionProps) {
  const { ref, inView } = useInView<HTMLElement>(0.15);
  const types = catalog.data ?? [];
  const rows = compareRows(types);

  return (
    <section
      ref={ref}
      className={styles.root}
      data-in-view={inView ? "" : undefined}
      aria-labelledby="compare-title"
    >
      <SectionHeading
        id="compare-title"
        kicker="Lado a lado"
        title={["Compare as ", "suítes."]}
        note="Valores por noite, para duas pessoas, com café da manhã e taxas incluídos."
      />

      {types.length === 0 ? (
        <CatalogStatus catalog={catalog} />
      ) : (
        <>
          <div className={styles.wide}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <td />
                  {types.map((type, index) => (
                    <th key={type.code} scope="col">
                      <span className={styles.thumb}>
                        <PhotoFragment
                          className={styles.photo}
                          src={type.photoUrl}
                          shard={shardFor(index)}
                          alt=""
                          sizes="24vw"
                        />
                      </span>
                      <span className={styles.name}>{type.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label} data-kind={row.kind}>
                    <th scope="row">{row.label}</th>
                    {row.kind === "shared" ? (
                      <td colSpan={types.length}>{row.values[0]}</td>
                    ) : (
                      row.values.map((value, index) => (
                        <td key={types[index].code}>
                          <CompareValue row={row} value={value} />
                        </td>
                      ))
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td />
                  {types.map((type) => (
                    <td key={type.code}>
                      <SectionLink
                        href="#reserva"
                        className={styles.book}
                        onNavigate={() => onChoose(type.code)}
                      >
                        Reservar
                      </SectionLink>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>

          <ul className={styles.cards}>
            {types.map((type, index) => (
              <li key={type.code} className={styles.card}>
                <span className={styles.thumb}>
                  <PhotoFragment
                    className={styles.photo}
                    src={type.photoUrl}
                    shard={shardFor(index)}
                    alt=""
                    sizes="80vw"
                  />
                </span>
                <h3 className={styles.name}>{type.name}</h3>
                <dl className={styles.list}>
                  {rows.map((row) => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>
                        <CompareValue row={row} value={row.values[index]} />
                      </dd>
                    </div>
                  ))}
                </dl>
                <SectionLink
                  href="#reserva"
                  className={styles.book}
                  onNavigate={() => onChoose(type.code)}
                >
                  Reservar
                </SectionLink>
              </li>
            ))}
          </ul>
        </>
      )}

      <p>
        <Link href="/acomodacoes" className={styles.all}>
          Ver todas as acomodações
        </Link>
      </p>
    </section>
  );
}
