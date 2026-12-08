import type { Metadata, Viewport } from "next";
import {
  Atkinson_Hyperlegible,
  Cormorant_Garamond,
  DM_Sans,
  DM_Serif_Display,
  Inter,
  JetBrains_Mono,
  Karla,
  Playfair_Display,
} from "next/font/google";
import type { ReactNode } from "react";
import AuthProvider from "./_shared/auth/AuthProvider/AuthProvider";
import { tvScript } from "./_shared/lib/device/tv-script";
import CustomCursor from "./_shared/overlays/CustomCursor/CustomCursor";
import SectionCurtain from "./_shared/overlays/SectionCurtain/SectionCurtain";
import { loaderNoScript } from "./_shared/overlays/SiteLoader/site-loader-script";
import TouchEffect from "./_shared/overlays/TouchEffect/TouchEffect";
import AccountPanel from "./_shared/panels/account-panel/AccountPanel/AccountPanel";
import PanelProvider from "./_shared/panels/PanelProvider/PanelProvider";
import SettingsPanel from "./_shared/panels/settings-panel/SettingsPanel/SettingsPanel";
import SettingsProvider from "./_shared/panels/settings-panel/SettingsProvider/SettingsProvider";
import { settingsScript } from "./_shared/panels/settings-panel/settings-utils/settings-script";
import SettingsCapsule from "./_shared/settings-capsule/SettingsCapsule/SettingsCapsule";
import SmoothScrollProvider from "./_shared/smooth-scroll/SmoothScrollProvider/SmoothScrollProvider";
import ActiveSectionProvider from "./_shared/site-header/header-hooks/ActiveSectionProvider";
import SiteHeaderLayout from "./_shared/site-header/SiteHeaderLayout/SiteHeaderLayout";
import "./_styles/main.scss";

/*
 * As fontes padrão, servidas pelo next/font como variáveis CSS (--font-*-web),
 * que o _root.scss lê com um nome de reserva.
 */
const fontTitle = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-title-web",
  display: "swap",
});

const fontBody = Inter({
  subsets: ["latin"],
  variable: "--font-body-web",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono-web",
  display: "swap",
});

/* Fontes opcionais dos Ajustes: sem preload, o navegador só baixa a que for escolhida. */
const fontElegantTitle = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-elegant-title",
  display: "swap",
  preload: false,
});

const fontElegantBody = Karla({
  subsets: ["latin"],
  variable: "--font-elegant-body",
  display: "swap",
  preload: false,
});

const fontModernTitle = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-modern-title",
  display: "swap",
  preload: false,
});

const fontModernBody = DM_Sans({
  subsets: ["latin"],
  variable: "--font-modern-body",
  display: "swap",
  preload: false,
});

const fontEasy = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-easy",
  display: "swap",
  preload: false,
});

/* Todas as variáveis de fonte no <html>, para os Ajustes trocarem a fonte só pelo CSS. */
const FONT_VARIABLES = [
  fontTitle,
  fontBody,
  fontMono,
  fontElegantTitle,
  fontElegantBody,
  fontModernTitle,
  fontModernBody,
  fontEasy,
]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: { default: "Aegir", template: "%s · Aegir" },
  description:
    "Aegir, hotel na costa sudoeste de Milos, nas Cíclades: suítes e vilas em terraços sobre uma enseada, Spa Termal encaixado na rocha e o pôr do sol no mar.",
  // <meta name="google" content="notranslate">: o tradutor do navegador não
  // oferece traduzir a página (veja o translate="no" no <html>, abaixo).
  other: { google: "notranslate" },
};

/*
 * O site tem os dois temas (o :root troca o color-scheme junto com o tema).
 * Declarar só "light" dizia ao navegador que não havia tema escuro, e o modo
 * escuro forçado do celular (Samsung Internet, o "auto dark" do Chrome)
 * repintava a página e escurecia as fotos por cima do nosso tema.
 */
export const viewport: Viewport = {
  colorScheme: "light dark",
};

/*
 * O tema salvo (sem escolha, o do sistema), e a marca data-js: o JavaScript
 * está rodando. Sem ela (JS desligado ou bloqueado), o mixin no-js mostra as
 * cenas paradas e legíveis.
 */
const themeScript = `(function(){var d=document.documentElement;d.setAttribute("data-js","");var t=null;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="dark"&&t!=="light"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.dataset.theme=t})()`;

/*
 * A casca de todas as páginas. Os scripts do <head> marcam o <html> (tema,
 * Ajustes e TV) antes da primeira pintura; por isso o <html> tem
 * suppressHydrationWarning, já que os atributos dele não batem com os do
 * servidor. Os providers e as camadas fixas (painéis, cortina, cursor)
 * envolvem cada rota.
 *
 * translate="no": no celular, o tradutor do navegador reescrevia o texto
 * antes de o React hidratar. O texto não batia com o do servidor, o React
 * tentava remover nós que o tradutor já tinha trocado (removeChild) e a
 * página inteira caía em "Application error".
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      translate="no"
      className={FONT_VARIABLES}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: settingsScript }} />
        <script dangerouslySetInnerHTML={{ __html: tvScript }} />
        <noscript>
          <style>{loaderNoScript}</style>
        </noscript>
      </head>
      <body>
        <a href="#conteudo" className="skip-link">
          Pular para o conteúdo
        </a>
        <AuthProvider>
          <SettingsProvider>
            <PanelProvider>
              <SmoothScrollProvider>
                <ActiveSectionProvider>
                  <SiteHeaderLayout />
                  {children}
                  <SettingsCapsule />
                  <SettingsPanel />
                  <AccountPanel />
                  <SectionCurtain />
                  <CustomCursor />
                  <TouchEffect />
                </ActiveSectionProvider>
              </SmoothScrollProvider>
            </PanelProvider>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
