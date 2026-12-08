"use client";

import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import FooterContent from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/FooterContent/FooterContent";
import FooterFragments from "@/app/(landing)/landing-layout/LandingFooter/FooterFragments/FooterFragments";
import styles from "./LandingFooter.module.scss";

/*
 * O rodapé da landing. Com animação (Ajustes fora do "simples" e sem
 * "menos movimento"), a cena dos fragmentos, que já traz o conteúdo dentro;
 * senão, só o conteúdo, parado.
 */
export default function LandingFooter() {
  const { settings, ready } = useSettings();
  const lessMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const animated = ready && settings.footer !== "simple" && !lessMotion;

  return (
    <footer id="rodape" className={styles.root} aria-label="Rodapé" data-seam-line="">
      {animated ? <FooterFragments shape={settings.footer === "shell" ? "shell" : "helix"} /> : <FooterContent />}
    </footer>
  );
}
