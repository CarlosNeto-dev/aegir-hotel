"use client";

import PhotoShapePreview from "../../settings-controls/PhotoShapePreview/PhotoShapePreview";
import SettingSwitch from "../../settings-controls/SettingSwitch/SettingSwitch";
import ShapePicker from "../../settings-controls/ShapePicker/ShapePicker";
import { useSettings } from "../../SettingsProvider/SettingsProvider";
import {
  FOOTER_OPTIONS,
  GRAPHICS_SWITCHES,
  PHOTO_SHAPE_OPTIONS,
} from "../../settings-utils/settings-options";
import type { PointerKind } from "@/app/_shared/lib/device/pointer-kind";
import type { GraphicsPart } from "../../settings-utils/settings-routes";
import styles from "./GraphicsSection.module.scss";

/* A rolagem suave mexe na roda do mouse: sem mouse, a chave dela não aparece. */
const MOUSE_ONLY = new Set<string>(["smoothScroll"]);

/*
 * Só as partes que a página pede (parts, da tabela de rotas): na TV e na
 * lista de acomodações sobra o formato das fotos, porque lá não se rola e
 * não há rodapé.
 */
export default function GraphicsSection({
  pointer,
  showVideos,
  parts,
}: {
  pointer: PointerKind;
  showVideos: boolean;
  parts: readonly GraphicsPart[];
}) {
  const { settings, update } = useSettings();
  const items = GRAPHICS_SWITCHES.filter(
    (item) => parts.includes(item.id) && (pointer === "mouse" || !MOUSE_ONLY.has(item.id)),
  );

  return (
    <div className={styles.root}>
      {items.map((item) => (
        <SettingSwitch
          key={item.id}
          label={item.label}
          summary={item.summary}
          checked={settings[item.id]}
          onChange={(checked) => update(item.id, checked)}
        />
      ))}

      {parts.includes("photoShape") && (
        <div className={styles.group}>
          <ShapePicker
            name="photoShape"
            legend="Formato das fotos"
            options={PHOTO_SHAPE_OPTIONS}
            value={settings.photoShape}
            onChange={(id) => update("photoShape", id)}
            showVideos={showVideos}
            preview={(id) => <PhotoShapePreview shape={id} />}
          />
        </div>
      )}

      {parts.includes("footer") && (
        <div className={styles.group}>
          <ShapePicker
            name="footer"
            legend="Rodapé"
            group="footer"
            options={FOOTER_OPTIONS}
            value={settings.footer}
            onChange={(id) => update("footer", id)}
            showVideos={showVideos}
          />
        </div>
      )}
    </div>
  );
}
