"use client";

import SegmentedChoice from "@/app/_shared/panels/settings-panel/settings-controls/SegmentedChoice/SegmentedChoice";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import { SPEED_OPTIONS } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";
import styles from "./SpeedSection.module.scss";

/* A seção Velocidade: o tempo das animações e quanto se rola em cada parte. */
export default function SpeedSection() {
  const { settings, update } = useSettings();

  return (
    <div className={styles.root}>
      <SegmentedChoice
        name="speed"
        legend="Ritmo da página"
        options={SPEED_OPTIONS}
        value={settings.speed}
        onChange={(id) => update("speed", id)}
      />
    </div>
  );
}
