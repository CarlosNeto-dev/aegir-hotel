"use client";

import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import SettingsButton from "@/app/_shared/settings-capsule/SettingsButton/SettingsButton";
import ThemeToggle from "@/app/_shared/settings-capsule/ThemeToggle/ThemeToggle";
import styles from "./SettingsCapsule.module.scss";

/*
 * A cápsula do canto, com o Tema e os Ajustes. Enquanto algum painel está
 * aberto, ela some (data-layer).
 */
export default function SettingsCapsule() {
  const { layer } = usePanels();

  return (
    <div className={styles.root} data-layer={layer ?? undefined} data-settings-capsule="" data-theme-piece="">
      <ThemeToggle />
      <span className={styles.divider} aria-hidden="true" />
      <SettingsButton />
    </div>
  );
}
