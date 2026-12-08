"use client";

import SettingSwitch from "@/app/_shared/panels/settings-panel/settings-controls/SettingSwitch/SettingSwitch";
import TextSizePicker from "@/app/_shared/panels/settings-panel/settings-controls/TextSizePicker/TextSizePicker";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import { ACCESSIBILITY_SWITCHES } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";
import styles from "./AccessibilitySection.module.scss";

/* Na TV não tem moldura de teclado andando pela página: sai o "Foco reforçado". */
const TV_HIDDEN = new Set<string>(["strongFocus"]);

/* A seção Acessibilidade: o tamanho do texto e as chaves de contraste e foco. */
export default function AccessibilitySection({ tv = false }: { tv?: boolean }) {
  const { settings, update } = useSettings();
  const switches = ACCESSIBILITY_SWITCHES.filter((item) => !tv || !TV_HIDDEN.has(item.id));

  return (
    <div className={styles.root}>
      <TextSizePicker
        value={settings.textSize}
        onChange={(id) => update("textSize", id)}
      />

      <div className={styles.switches}>
        {switches.map((item) => (
          <SettingSwitch
            key={item.id}
            label={item.label}
            summary={item.summary}
            checked={settings[item.id]}
            onChange={(checked) => update(item.id, checked)}
          />
        ))}
      </div>
    </div>
  );
}
