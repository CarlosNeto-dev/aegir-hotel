"use client";

import { useCatalog } from "../CatalogProvider/CatalogProvider";
import MainAside from "./aside/MainAside/MainAside";
import { useHashScroll } from "./main-hooks/useHashScroll";
import CompareSection from "./sections/CompareSection/CompareSection";
import DaySection from "./sections/DaySection/DaySection";
import GallerySection from "./sections/GallerySection/GallerySection";
import OpeningSection from "./sections/OpeningSection/OpeningSection";
import SuitesSection from "./sections/SuitesSection/SuitesSection";
import styles from "./LandingMain.module.scss";

export default function LandingMain() {
  /* O catálogo da landing (CatalogProvider): o erro e o "Tentar novamente" valem para todas as seções. */
  const catalog = useCatalog();

  useHashScroll(!catalog.loading);

  return (
    /* data-catalog: a tela de carregamento (SiteLoader) espera o "ready". */
    <main id="conteudo" className={styles.root} data-catalog={catalog.loading ? "loading" : "ready"}>
      <div className={styles.sections}>
        <OpeningSection />
        <SuitesSection catalog={catalog} />
        <CompareSection catalog={catalog} />
        <DaySection />
        <GallerySection />
      </div>
      <MainAside />
    </main>
  );
}
