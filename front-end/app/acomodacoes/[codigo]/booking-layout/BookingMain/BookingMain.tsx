"use client";

import { useEffect, useMemo } from "react";
import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { withDetails, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { suitePage } from "@/app/_shared/lib/pages";
import TvRedirect from "@/app/acomodacoes/accommodations-layout/TvRedirect/TvRedirect";
import { useBookingState } from "../../booking-utils/useBookingState";
import BookingScreen from "../BookingScreen/BookingScreen";
import BookingSkeleton from "../BookingSkeleton/BookingSkeleton";
import BookingTab from "../BookingTab/BookingTab";
import styles from "./BookingMain.module.scss";

const TEXT = {
  loading: "Carregando as suítes…",
  empty: "Nenhuma suíte disponível no momento.",
  error: "Não foi possível carregar as suítes.",
  retry: "Tentar novamente",
} as const;

/*
 * O que a região "status" anuncia. Ela fica sempre no HTML, mesmo vazia,
 * porque um leitor de tela só anuncia mudanças numa região que já existia.
 */
function statusText(loading: boolean, suites: readonly SuiteView[] | null): string {
  if (loading) return TEXT.loading;
  if (suites && suites.length === 0) return TEXT.empty;
  return "";
}

/*
 * A página de reserva: guarda o estado e entrega ao BookingScreen, que escolhe
 * a tela (computador: uma tela só; celular: uma página que rola). A suíte
 * fica no endereço (/acomodacoes/<codigo>, com replaceState, para o Voltar
 * sair da página e não andar pelas suítes). A regra da estadia (datas e
 * hóspedes que sobrevivem à troca de suíte, foto que volta à primeira) mora
 * no useBookingState, o mesmo da TV. Na TV esta página não existe: ela deixa
 * o pedido da suíte e vai para o modo reserva da landing (TvRedirect).
 */
export default function BookingMain({ initialCode }: { initialCode: string | null }) {
  const tv = useTvMode();
  const { data, error, loading, retry } = useAccommodationTypes();
  const suites = useMemo(() => (data ? data.map(withDetails) : null), [data]);
  const booking = useBookingState(suites, initialCode);
  const { suite, stay } = booking;
  const status = statusText(loading, suites);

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
      <p className={styles.status} role="status" data-empty={status === "" || undefined}>
        {status}
      </p>

      {error && (
        <div className={styles.error} role="alert">
          <p>{TEXT.error}</p>
          <button type="button" className={styles.retry} onClick={retry}>
            {TEXT.retry}
          </button>
        </div>
      )}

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
