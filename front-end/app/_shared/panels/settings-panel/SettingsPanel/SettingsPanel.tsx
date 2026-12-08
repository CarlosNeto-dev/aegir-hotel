"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import SidePanel from "@/app/_shared/panels/SidePanel/SidePanel";
import { ACTIONS } from "@/app/_shared/site-header/header-utils/header-items";
import AccessibilitySection from "@/app/_shared/panels/settings-panel/settings-sections/AccessibilitySection/AccessibilitySection";
import GraphicsSection from "@/app/_shared/panels/settings-panel/settings-sections/GraphicsSection/GraphicsSection";
import LettersSection from "@/app/_shared/panels/settings-panel/settings-sections/LettersSection/LettersSection";
import PointerSection from "@/app/_shared/panels/settings-panel/settings-sections/PointerSection/PointerSection";
import PresetsSection from "@/app/_shared/panels/settings-panel/settings-sections/PresetsSection/PresetsSection";
import ScreenSection from "@/app/_shared/panels/settings-panel/settings-sections/ScreenSection/ScreenSection";
import SpeedSection from "@/app/_shared/panels/settings-panel/settings-sections/SpeedSection/SpeedSection";
import {
  getRouteSettings,
  getSectionText,
} from "@/app/_shared/panels/settings-panel/settings-utils/settings-routes";
import { usePointerKind } from "@/app/_shared/lib/device/usePointerKind";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import styles from "./SettingsPanel.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

const SAVED_HERE = "As escolhas ficam salvas neste navegador.";

/*
 * Logado, a conta guarda quase tudo; o que depende da força do aparelho fica
 * nele (useAccountSettings).
 */
const SAVED_IN_ACCOUNT = "Salvas na sua conta. Rolagem, letras e velocidade ficam neste navegador.";

/* A TV não mostra rolagem, letras nem velocidade: lá, a frase não fala delas. */
const SAVED_IN_ACCOUNT_TV = "As escolhas ficam salvas na sua conta.";

/* Onde as escolhas ficam guardadas, para quem está logado ou não, na TV ou não. */
function savedWhere(signedIn: boolean, tv: boolean): string {
  if (!signedIn) return SAVED_HERE;
  return tv ? SAVED_IN_ACCOUNT_TV : SAVED_IN_ACCOUNT;
}

/*
 * O painel de Ajustes. Cada página mostra só as seções que mudam alguma
 * coisa nela (getRouteSettings): na landing da TV não há rolagem, cursor nem
 * rodapé, e ficam a fonte, o formato das fotos e a acessibilidade.
 *
 * Os vídeos de demonstração só entram depois que o painel abre pela
 * primeira vez (hasOpened), e ficam depois disso.
 */
export default function SettingsPanel() {
  const baseId = useId();
  const { layer } = usePanels();
  const pathname = usePathname();
  const pointer = usePointerKind();
  const tv = useTvMode();
  const { guest } = useAuth();
  const [hasOpened, setHasOpened] = useState(false);
  const route = getRouteSettings(pathname, tv);

  useEffect(() => {
    if (layer === "settings") setHasOpened(true);
  }, [layer]);

  return (
    <SidePanel
      layer="settings"
      id={ACTIONS.settings.controls}
      eyebrow={route.label}
      title={ACTIONS.settings.label}
      foot={<p>{savedWhere(Boolean(guest), tv)}</p>}
    >
      <div className={styles.root}>
        {route.sections.map((id, index) => {
          const text = getSectionText(id, pointer, tv);
          const headingId = `${baseId}-${id}`;

          return (
            <section
              key={id}
              className={styles.section}
              aria-labelledby={headingId}
            >
              <span className={styles.number}>{twoDigits(index + 1)}</span>
              <div className={styles.text}>
                <h3 id={headingId}>{text.label}</h3>
                <p>{text.summary}</p>
              </div>
              <div className={styles.content}>
                {id === "presets" && <PresetsSection />}
                {id === "pointer" && (
                  <PointerSection pointer={pointer} showVideos={hasOpened} />
                )}
                {id === "letters" && <LettersSection showVideos={hasOpened} tv={tv} />}
                {id === "graphics" && (
                  <GraphicsSection pointer={pointer} showVideos={hasOpened} parts={route.graphics} />
                )}
                {id === "speed" && <SpeedSection />}
                {id === "accessibility" && <AccessibilitySection tv={tv} />}
                {id === "screen" && <ScreenSection tv={tv} />}
              </div>
            </section>
          );
        })}
      </div>
    </SidePanel>
  );
}
