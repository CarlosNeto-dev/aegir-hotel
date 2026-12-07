"use client";

import PresetPicker from "../../settings-controls/PresetPicker/PresetPicker";
import { useSettings } from "../../SettingsProvider/SettingsProvider";
import styles from "./PresetsSection.module.scss";

/* A seção Predefinições: uma escolha muda vários Ajustes de uma vez (applyPreset). */
export default function PresetsSection() {
  const { preset, applyPreset } = useSettings();

  return (
    <div className={styles.root}>
      <PresetPicker value={preset} onChange={applyPreset} />
    </div>
  );
}
