"use client";

import { useId, type ReactNode } from "react";
import { demoVideo } from "@/app/_shared/panels/settings-panel/settings-utils/settings-options";
import DemoVideo from "@/app/_shared/panels/settings-panel/settings-controls/DemoVideo/DemoVideo";
import styles from "./ShapePicker.module.scss";

type ShapeOption<Id extends string> = { id: Id; label: string };

type ShapePickerProps<Id extends string> = {
  name: string;
  legend: string;
  group?: "cursor" | "touch" | "focus" | "footer";
  options: readonly ShapeOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  showVideos: boolean;
  /* Uma prévia própria (ex.: os formatos de foto), no lugar do vídeo. */
  preview?: (id: Id) => ReactNode;
};

/*
 * Os formatos de um efeito, cada um com a sua prévia: o vídeo de
 * demonstração do grupo (só com showVideos) ou a prévia própria. O nome
 * do rádio é só o rótulo (aria-labelledby): o botão do vídeo mora dentro do
 * <label>, e o nome dele ("Tocar a demonstração") entraria no da opção.
 */
export default function ShapePicker<Id extends string>({
  name,
  legend,
  group,
  options,
  value,
  onChange,
  showVideos,
  preview,
}: ShapePickerProps<Id>) {
  const baseId = useId();

  return (
    <fieldset className={styles.root}>
      <legend className={styles.legend}>{legend}</legend>

      <div className={styles.grid}>
        {options.map((option) => (
          <label key={option.id} className={styles.option}>
            <input
              type="radio"
              className={styles.input}
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              aria-labelledby={`${baseId}-${option.id}`}
            />
            <span className={styles.preview}>
              {preview
                ? preview(option.id)
                : showVideos && group && <DemoVideo src={demoVideo(group, option.id)} />}
            </span>
            <span id={`${baseId}-${option.id}`} className={styles.label}>
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
