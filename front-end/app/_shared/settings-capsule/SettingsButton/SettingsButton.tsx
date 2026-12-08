"use client";

import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { ACTIONS } from "@/app/_shared/site-header/header-utils/header-items";
import { IconSettings } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import styles from "./SettingsButton.module.scss";

/* Abre e fecha o painel de Ajustes. O aria-expanded diz se ele está aberto. */
export default function SettingsButton() {
  const { layer, toggle } = usePanels();

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.button}
        aria-expanded={layer === "settings"}
        aria-controls={ACTIONS.settings.controls}
        onClick={() => toggle("settings")}
      >
        <IconSettings />
        <span className={styles.text}>{ACTIONS.settings.label}</span>
      </button>
    </div>
  );
}
