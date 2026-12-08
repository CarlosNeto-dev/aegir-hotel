import LandingFooter from "@/app/(landing)/landing-layout/LandingFooter/LandingFooter";
import LandingMain from "@/app/(landing)/landing-layout/LandingMain/LandingMain";
import ProgressBar from "@/app/(landing)/landing-layout/overlays/ProgressBar/ProgressBar";
import ScrollCue from "@/app/(landing)/landing-layout/overlays/ScrollCue/ScrollCue";
import CatalogProvider from "@/app/(landing)/landing-layout/CatalogProvider/CatalogProvider";
import LandingScreen from "@/app/(landing)/landing-tv/LandingScreen/LandingScreen";
import TvLanding from "@/app/(landing)/landing-tv/TvLanding/TvLanding";
import SiteLoader from "@/app/_shared/overlays/SiteLoader/SiteLoader";
import styles from "./page.module.scss";

/*
 * A landing (/). O CatalogProvider envolve as duas versões, a longa e a da TV,
 * para as duas lerem a mesma busca do catálogo. O LandingScreen escolhe qual
 * delas aparece; o SiteLoader fica por fora e cobre a página enquanto ela
 * carrega.
 */
export default function Page() {
  return (
    <div className={styles.root}>
      <SiteLoader />
      <CatalogProvider>
        <LandingScreen tv={<TvLanding />}>
          <ProgressBar />
          <LandingMain />
          <LandingFooter />
          <ScrollCue />
        </LandingScreen>
      </CatalogProvider>
    </div>
  );
}
