"use client";

import styles from "./SettingSwitch.module.scss";

type SettingSwitchProps = {
  label: string;
  summary: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/*
 * Uma chave liga/desliga, com nome e resumo. É um checkbox com role="switch",
 * para o leitor de tela dizer "ligado" ou "desligado". O data-keep-motion a
 * deixa deslizar mesmo com menos movimento (_settings.scss).
 */
export default function SettingSwitch({
  label,
  summary,
  checked,
  onChange,
}: SettingSwitchProps) {
  return (
    <label className={styles.root} data-keep-motion>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        <span className={styles.summary}>{summary}</span>
      </span>

      <input
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </label>
  );
}
