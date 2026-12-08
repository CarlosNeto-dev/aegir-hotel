"use client";

import { useEffect, useMemo } from "react";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import CatalogStatus from "@/app/_shared/catalog/CatalogStatus/CatalogStatus";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { suitePage } from "@/app/_shared/lib/pages";
import TvRedirect from "@/app/acomodacoes/accommodations-layout/TvRedirect/TvRedirect";
import { useBookingState } from "@/app/_shared/booking/booking-hooks/useBookingState";
import BookingScreen from "@/app/acomodacoes/[codigo]/booking-layout/BookingScreen/BookingScreen";
import BookingSkeleton from "@/app/acomodacoes/[codigo]/booking-layout/BookingSkeleton/BookingSkeleton";
import BookingTab from "@/app/_shared/booking/BookingTab/BookingTab";
import styles from "./BookingMain.module.scss";

/*
 * A página de reserva: guarda o estado e entrega ao BookingScreen, que escolhe
 * a tela (computador: uma tela só; celular: uma página que rola). A suíte
 * fica no endereço (/acomodacoes/<codigo>, com replaceState, para o Voltar
 * sair da página e não andar pelas suítes). A regra da estadia (datas e
 * hóspedes que sobrevivem à troca de suíte, foto que volta à primeira) mora
 * no useBookingState, o mesmo da TV. Na TV esta página não existe: ela deixa
 * o pedido da suíte e vai para o modo reserva da landing (TvRedirect).
 * O catálogo vem do CatalogProvider do layout raiz, a mesma busca do header;
 * carregando, vazio e erro são o CatalogStatus, como na lista.
 */
export default function BookingMain({ initialCode }: { initialCode: string | null }) {
  const tv = useTvMode();
  const catalog = useCatalog();
  const { data, loading } = catalog;
  const suites = useMemo(() => (data ? data.map(withDetails) : null), [data]);
  const booking = useBookingState(suites, initialCode);
  const { suite, stay } = booking;

  useEffect(() => {
    if (tv || !suite) return;
    const path = suitePage(suite.code);
    if (window.location.pathname !== path) window.history.replaceState(null, "", path);
  }, [tv, suite]);

  if (tv) return <TvRedirect code={initialCode} />;

  return (
    <main
      id="conteudo"
      className={styles.root}
      data-one-screen=""
      data-theme-cascade=""
      data-ready={suite ? "" : undefined}
      data-catalog={loading ? "loading" : "ready"}
    >
      <CatalogStatus catalog={catalog} className={styles.status} />

      {loading && !suite && <BookingSkeleton />}

      {suite && (
        <BookingScreen
          {...booking}
          suite={suite}
          tab={<BookingTab suite={suite} stay={stay} today={todayInAthens()} />}
        />
      )}
    </main>
  );
}
