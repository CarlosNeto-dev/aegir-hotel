"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CatalogStatus from "@/app/_shared/catalog/CatalogStatus/CatalogStatus";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";
import { indexFromHash } from "@/app/acomodacoes/accommodations-layout/accommodations-utils";
import AccommodationsSkeleton from "@/app/acomodacoes/accommodations-layout/AccommodationsSkeleton/AccommodationsSkeleton";
import SuiteFeature from "@/app/acomodacoes/accommodations-layout/SuiteFeature/SuiteFeature";
import SuiteRail from "@/app/acomodacoes/accommodations-layout/SuiteRail/SuiteRail";
import TvRedirect from "@/app/acomodacoes/accommodations-layout/TvRedirect/TvRedirect";
import styles from "./AccommodationsMain.module.scss";

/*
 * Uma troca leva a saída do texto (0,4 s) mais a entrada (1,1 s) do
 * SuiteFeature; a trava cobre a parte que se vê mudar, para que clicar sem
 * parar na seta não empilhe trocas. Segue a Velocidade dos Ajustes, e some
 * com menos movimento, onde a troca é instantânea.
 */
const SWITCH_LOCK_MS = 1100;

/* A trava desta troca, já na Velocidade escolhida; zero com menos movimento. */
function switchLock(): number {
  return prefersLessMotion() ? 0 : SWITCH_LOCK_MS * savedPace(1);
}

/*
 * O catálogo: uma suíte em destaque e o trilho com todas. A suíte escolhida
 * vai para o hash (#villa-enseada), e é por ele que o "Acomodações" do
 * header devolve a pessoa à suíte de onde ela veio. Na TV esta página não
 * existe: ela deixa o pedido do "Onde dormir" e vai para a landing, onde a
 * TV reserva (TvRedirect).
 */
export default function AccommodationsMain() {
  const catalog = useCatalog();
  const tv = useTvMode();
  const [chosen, setChosen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const lockUntilRef = useRef(0);
  const suites = useMemo(() => catalog.data?.map(withDetails) ?? [], [catalog.data]);

  /*
   * Antes da primeira escolha vale o hash. O catálogo só chega no navegador,
   * então ler window aqui nunca acontece no servidor.
   */
  const start = suites.length > 0 ? indexFromHash(window.location.hash, suites.map((suite) => suite.code)) : 0;
  const active = Math.min(chosen ?? start, Math.max(suites.length - 1, 0));

  /*
   * Um hash novo sem recarregar (digitado na barra, um link na mesma página)
   * troca o destaque: o endereço e a tela nunca discordam.
   */
  useEffect(() => {
    if (suites.length === 0) return;
    const codes = suites.map((suite) => suite.code);
    const follow = () => setChosen(indexFromHash(window.location.hash, codes));
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [suites]);

  /* A trava acaba sozinha: as setas do trilho voltam a responder (e a parecer que respondem). */
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setBusy(false), Math.max(0, lockUntilRef.current - Date.now()));
    return () => window.clearTimeout(timer);
  }, [busy]);

  /*
   * Troca o destaque, fora da trava, e põe o código no hash com
   * replaceState: o Voltar não anda pelas suítes.
   */
  function select(index: number) {
    if (index === active || Date.now() < lockUntilRef.current) return;
    const lock = switchLock();
    lockUntilRef.current = Date.now() + lock;
    setBusy(lock > 0);
    setChosen(index);
    window.history.replaceState(null, "", `#${suites[index].code}`);
  }

  if (tv) return <TvRedirect code={null} />;

  return (
    <main id="conteudo" className={styles.root} data-one-screen="" data-catalog={catalog.loading ? "loading" : "ready"}>
      <h1 className={styles.title}>Acomodações</h1>

      {suites.length > 0 ? (
        <>
          <SuiteFeature suites={suites} active={active} />
          <SuiteRail suites={suites} active={active} onSelect={select} busy={busy} />
        </>
      ) : (
        <>
          <CatalogStatus catalog={catalog} className={styles.status} />
          {catalog.loading && <AccommodationsSkeleton />}
        </>
      )}
    </main>
  );
}
