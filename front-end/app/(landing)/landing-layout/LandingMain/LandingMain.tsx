"use client";

import { useState } from "react";
import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import MainAside from "./aside/MainAside/MainAside";
import { useHashScroll } from "./main-hooks/useHashScroll";
import BookingSection from "./sections/BookingSection/BookingSection";
import CompareSection from "./sections/CompareSection/CompareSection";
import DaySection from "./sections/DaySection/DaySection";
import GallerySection from "./sections/GallerySection/GallerySection";
import NumbersSection from "./sections/NumbersSection/NumbersSection";
import OpeningSection from "./sections/OpeningSection/OpeningSection";
import SuitesSection from "./sections/SuitesSection/SuitesSection";
import styles from "./LandingMain.module.scss";

export default function LandingMain() {
  /*
   * Uma busca só do catálogo, repartida entre as três seções: o erro e o
   * "Tentar novamente" valem para todas ao mesmo tempo.
   */
  const catalog = useAccommodationTypes();
  const [chosen, setChosen] = useState("");
  /* Sem escolha (ou com um código que sumiu do catálogo), vale o primeiro tipo. */
  const code = catalog.data?.some((type) => type.code === chosen)
    ? chosen
    : (catalog.data?.[0]?.code ?? "");

  useHashScroll(!catalog.loading);

  return (
    /* data-catalog: a tela de carregamento (SiteLoader) espera o "ready". */
    <main id="conteudo" className={styles.root} data-catalog={catalog.loading ? "loading" : "ready"}>
      <div className={styles.sections}>
        <OpeningSection />
        <SuitesSection catalog={catalog} onChoose={setChosen} />
        <CompareSection catalog={catalog} onChoose={setChosen} />
        <DaySection />
        <GallerySection />
        <NumbersSection />
        <BookingSection catalog={catalog} code={code} onCodeChange={setChosen} />
      </div>
      <MainAside />
    </main>
  );
}
