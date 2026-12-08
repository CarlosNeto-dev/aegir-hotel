"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo } from "react";
import FactList from "@/app/_shared/catalog/FactList/FactList";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { suitePage } from "@/app/_shared/lib/pages";
import { followWithCurtain } from "@/app/_shared/lib/section-nav";
import VanishText from "@/app/_shared/text/VanishText/VanishText";
import { featureText } from "@/app/acomodacoes/accommodations-layout/accommodations-utils";
import styles from "./SuiteText.module.scss";

type SuiteTextProps = {
  view: SuiteView;
  on: boolean;
  /* O id do nome, só no texto ativo: é ele que dá o nome da seção. */
  nameId?: string;
};

/*
 * O texto de uma suíte no destaque. Fica empilhado com o das outras e só o
 * ativo aparece. É memo: numa troca só os dois textos que mudam de "on"
 * renderizam de novo, e não os de todas as suítes (cada um tem centenas de
 * peças de VanishText).
 * - Kicker, nome e fatos vêm letra por letra; o resumo, palavra por palavra
 *   (texto longo: bem menos peças para animar a cada quadro).
 * - "Ver a suíte" troca de página atrás da cortina da landing ("Indo para"
 *   e o nome), que só desce com a página da suíte pronta.
 */
function SuiteText({ view, on, nameId }: SuiteTextProps) {
  const router = useRouter();
  const text = featureText(view);
  const href = suitePage(view.code);

  return (
    <div className={styles.root} data-on={on || undefined} aria-hidden={on ? undefined : true} inert={!on}>
      {text.kicker && <VanishText className={styles.kicker} parts={[text.kicker]} />}
      <VanishText as="h2" id={nameId} className={styles.name} parts={[view.name]} />
      <VanishText className={styles.summary} parts={[text.summary]} split="words" />

      {text.facts.length > 0 && (
        <div className={styles.facts}>
          <FactList facts={text.facts} vanish />
        </div>
      )}

      <Link
        className={styles.go}
        href={href}
        onClick={(event) => followWithCurtain(event, href, view.name, router.push)}
      >
        Ver a suíte
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </Link>
    </div>
  );
}

export default memo(SuiteText);
