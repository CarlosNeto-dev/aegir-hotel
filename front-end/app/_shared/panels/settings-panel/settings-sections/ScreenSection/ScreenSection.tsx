"use client";

import { useState } from "react";
import { setTvMode } from "@/app/_shared/lib/device/tv-preview";
import SettingSwitch from "../../settings-controls/SettingSwitch/SettingSwitch";
import styles from "./ScreenSection.module.scss";

const TV_SWITCH = {
  label: "Modo TV",
  summary: "Mostra o site como numa televisão: use as setas do teclado como controle remoto.",
} as const;

/*
 * A chave "Modo TV" (protótipo v4). Ligada, a landing vira o coverflow da
 * TV em qualquer tela; desligada, volta à página comum, até numa TV de
 * verdade. É o único jeito de sair do modo TV, por isso aparece nas duas
 * landings. A escolha não fica salva (setTvMode, em tv-preview.ts).
 *
 * A landing inteira troca por trás do painel; a região de status já nasce
 * vazia no DOM, para o leitor de tela pegar o aviso.
 */
export default function ScreenSection({ tv }: { tv: boolean }) {
  const [said, setSaid] = useState("");

  const change = (on: boolean) => {
    setTvMode(on);
    setSaid(on ? "Modo TV ligado." : "Modo TV desligado.");
  };

  return (
    <div className={styles.root}>
      <SettingSwitch {...TV_SWITCH} checked={tv} onChange={change} />
      <p className={styles.status} role="status">
        {said}
      </p>
    </div>
  );
}
