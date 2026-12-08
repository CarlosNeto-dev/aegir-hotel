"use client";

import { useCallback, useState } from "react";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import MainAside from "@/app/(landing)/landing-layout/LandingMain/aside/MainAside/MainAside";
import { useHashScroll } from "@/app/(landing)/landing-layout/LandingMain/main-hooks/useHashScroll";
import SuiteViewer from "@/app/(landing)/landing-layout/overlays/SuiteViewer/SuiteViewer";
import CompareSection from "@/app/(landing)/landing-layout/LandingMain/sections/CompareSection/CompareSection";
import DaySection from "@/app/(landing)/landing-layout/LandingMain/sections/DaySection/DaySection";
import GallerySection from "@/app/(landing)/landing-layout/LandingMain/sections/GallerySection/GallerySection";
import IslandSection from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/IslandSection";
import OpeningSection from "@/app/(landing)/landing-layout/LandingMain/sections/OpeningSection/OpeningSection";
import SuitesSection from "@/app/(landing)/landing-layout/LandingMain/sections/SuitesSection/SuitesSection";
import styles from "./LandingMain.module.scss";

/*
 * O <main> da versão longa: as seções em ordem, o fio de luz (MainAside) e um
 * visualizador de suíte só, que as Suítes e o Comparar abrem pelo código.
 */
export default function LandingMain() {
  /* O catálogo da landing (CatalogProvider): o erro e o "Tentar novamente" valem para todas as seções. */
  const catalog = useCatalog();
  /* A suíte aberta no visualizador (null = fechado). Sem hash na URL: é uma camada, não um lugar. */
  const [openCode, setOpenCode] = useState<string | null>(null);

  const suites = (catalog.data ?? []).map(withDetails);
  const closeViewer = useCallback(() => setOpenCode(null), []);

  useHashScroll(!catalog.loading);

  return (
    /* data-catalog: a tela de carregamento (SiteLoader) espera o "ready". */
    <main id="conteudo" className={styles.root} data-catalog={catalog.loading ? "loading" : "ready"}>
      <div className={styles.sections}>
        <OpeningSection />
        <SuitesSection catalog={catalog} onOpen={setOpenCode} />
        <CompareSection catalog={catalog} onOpen={setOpenCode} />
        <DaySection />
        <IslandSection />
        <GallerySection />
      </div>
      <MainAside />
      <SuiteViewer suites={suites} code={openCode} onChange={setOpenCode} onClose={closeViewer} />
    </main>
  );
}
