"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import CatalogStatus from "@/app/_shared/catalog/CatalogStatus/CatalogStatus";
import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { PREVIEW_HASH } from "@/app/_shared/lib/device/tv-detect";
import { useSpatialKeys } from "@/app/_shared/lib/device/useSpatialKeys";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";
import { suitePage } from "@/app/_shared/lib/pages";
import { goToPage, pageReady } from "@/app/_shared/lib/section-nav";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { indexFromHash } from "../accommodations-utils";
import SuiteFeature from "../SuiteFeature/SuiteFeature";
import SuiteRail from "../SuiteRail/SuiteRail";
import styles from "./AccommodationsMain.module.scss";

/*
 * Uma troca leva a saída do texto (0,4 s) mais a entrada (1,1 s) do
 * SuiteFeature; a trava cobre a parte que se vê mudar, para que clicar sem
 * parar na seta não empilhe trocas. Segue a Velocidade dos Ajustes, e some
 * com menos movimento, onde a troca é instantânea.
 */
const SWITCH_LOCK_MS = 1100;

function switchLock(): number {
  return prefersLessMotion() ? 0 : SWITCH_LOCK_MS * savedPace(1);
}

/*
 * O catálogo: uma suíte em destaque e o trilho com todas. A suíte escolhida
 * vai para o hash (#villa-enseada), e é por ele que o "Acomodações" do
 * header devolve a pessoa à suíte de onde ela veio. Na TV, as setas do
 * controle andam pela tela (useSpatialKeys), exceto com um painel aberto.
 */
export default function AccommodationsMain() {
  const catalog = useAccommodationTypes();
  const router = useRouter();
  const tv = useTvMode();
  const { layer } = usePanels();
  const [chosen, setChosen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const lockUntilRef = useRef(0);
  const suites = useMemo(() => catalog.data?.map(withDetails) ?? [], [catalog.data]);

  // Antes da primeira escolha vale o hash. O catálogo só chega no navegador,
  // então ler window aqui nunca acontece no servidor.
  const start = suites.length > 0 ? indexFromHash(window.location.hash, suites.map((suite) => suite.code)) : 0;
  const active = Math.min(chosen ?? start, Math.max(suites.length - 1, 0));

  // Um hash novo sem recarregar (digitado na barra, um link na mesma página)
  // troca o destaque: o endereço e a tela nunca discordam.
  useEffect(() => {
    if (suites.length === 0) return;
    const codes = suites.map((suite) => suite.code);
    const follow = () => setChosen(indexFromHash(window.location.hash, codes));
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [suites]);

  useSpatialKeys(tv && !layer);

  // A trava acaba sozinha: as setas do trilho voltam a responder (e a parecer que respondem).
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setBusy(false), Math.max(0, lockUntilRef.current - Date.now()));
    return () => window.clearTimeout(timer);
  }, [busy]);

  function select(index: number) {
    if (index === active || Date.now() < lockUntilRef.current) return;
    const lock = switchLock();
    lockUntilRef.current = Date.now() + lock;
    setBusy(lock > 0);
    setChosen(index);
    // Na prévia da TV o hash é o #tv, que liga a prévia: trocá-lo pela suíte
    // tiraria a página da TV no meio do uso.
    if (window.location.hash !== PREVIEW_HASH) window.history.replaceState(null, "", `#${suites[index].code}`);
  }

  /* Na TV, o OK na suíte acesa vai à página dela, pela mesma cortina do "Ver a suíte". */
  function open(index: number) {
    const { code, name } = suites[index];
    const href = suitePage(code);
    if (!goToPage(href, name, router.push, () => pageReady(href))) router.push(href);
  }

  return (
    <main id="conteudo" className={styles.root} data-one-screen="" data-catalog={catalog.loading ? "loading" : "ready"}>
      <h1 className={styles.title}>Acomodações</h1>

      {suites.length > 0 ? (
        <>
          <SuiteFeature suites={suites} active={active} />
          <SuiteRail suites={suites} active={active} onSelect={select} busy={busy} onOpen={tv ? open : undefined} />
        </>
      ) : (
        <CatalogStatus catalog={catalog} className={styles.status} />
      )}
    </main>
  );
}
