"use client";

import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import MainAside from "./aside/MainAside/MainAside";
import { useHashScroll } from "./main-hooks/useHashScroll";
import CompareSection from "./sections/CompareSection/CompareSection";
import DaySection from "./sections/DaySection/DaySection";
import GallerySection from "./sections/GallerySection/GallerySection";
import OpeningSection from "./sections/OpeningSection/OpeningSection";
import SuitesSection from "./sections/SuitesSection/SuitesSection";
import styles from "./LandingMain.module.scss";

export default function LandingMain() {
  /*
   * Uma busca só do catálogo, repartida entre as seções: o erro e o
   * "Tentar novamente" valem para todas ao mesmo tempo.
   */
  const catalog = useAccommodationTypes();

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
