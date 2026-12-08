"use client";

import { useState } from "react";
import { setTvMode } from "@/app/_shared/lib/device/tv-preview";
import SettingSwitch from "@/app/_shared/panels/settings-panel/settings-controls/SettingSwitch/SettingSwitch";
import styles from "./ScreenSection.module.scss";

const TV_SWITCH = {
  label: "Modo TV",
  summary: "Mostra o site como numa televisão: use as setas do teclado como controle remoto.",
} as const;

/*
 * A chave "Modo TV". Ligada, a página vira a versão da TV
 * (o coverflow na landing, o painel "Sua reserva" na suíte) em qualquer
 * tela; desligada, volta à página comum, até numa TV de verdade. É só para
 * testar: no build de produção a seção nem aparece (TV_SWITCH_SHOWN, em
 * settings-routes.ts). A escolha não fica salva (setTvMode, em tv-preview.ts).
 *
 * A página troca por trás do painel; a região de status já nasce vazia no
 * DOM, para o leitor de tela pegar o aviso.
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
