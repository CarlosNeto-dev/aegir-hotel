"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { withDetails, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import { suitePage } from "@/app/_shared/lib/pages";
import { clampGuests, resolveSuite, type Stay } from "../../booking-utils/booking-state";
import BookingCapsule from "../BookingCapsule/BookingCapsule";
import BookingStage from "../BookingStage/BookingStage";
import BookingTab from "../BookingTab/BookingTab";
import SuiteDrawers from "../SuiteDrawers/SuiteDrawers";
import styles from "./BookingMain.module.scss";

const TEXT = {
  loading: "Carregando as suítes…",
  empty: "Nenhuma suíte disponível no momento.",
  error: "Não foi possível carregar as suítes.",
  retry: "Tentar novamente",
} as const;

/* A estadia começa sem datas: a página nunca escolhe dias pela pessoa. */
const START: Stay = { checkIn: null, checkOut: null, guests: 2 };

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
 * A página de reserva: uma tela só, sem rolagem. O palco (a foto, o nome e as
 * setas), as gavetas no alto à direita, e embaixo a cápsula da estadia com a
 * aba de reserva atrás dela. A suíte fica no endereço
 * (/acomodacoes/<codigo>, com replaceState, para o Voltar sair da página e
 * não andar pelas suítes); as datas e os hóspedes ficam só aqui, então
 * sobrevivem à troca de suíte. A foto volta à primeira a cada suíte.
 */
export default function BookingMain({ initialCode }: { initialCode: string | null }) {
  const { data, error, loading, retry } = useAccommodationTypes();
  const [code, setCode] = useState(initialCode);
  const [stay, setStay] = useState<Stay>(START);
  const [photo, setPhoto] = useState(0);

  const suites = useMemo(() => (data ? data.map(withDetails) : null), [data]);
  const suite = resolveSuite(suites ?? [], code);
  const guests = suite ? clampGuests(stay.guests, suite.capacity) : stay.guests;
  const status = statusText(loading, suites);

  useEffect(() => {
    if (!suite) return;
    const path = suitePage(suite.code);
    if (window.location.pathname !== path) window.history.replaceState(null, "", path);
  }, [suite]);

  const handleSuite = useCallback(
    (next: string) => {
      const target = suites?.find((item) => item.code === next);
      if (!target) return;

      setCode(next);
      setStay((current) => ({ ...current, guests: clampGuests(current.guests, target.capacity) }));
      setPhoto(0);
    },
    [suites],
  );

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

      {suite && (
        <>
          <BookingStage suite={suite} index={photo} onIndex={setPhoto} />
          <SuiteDrawers key={`drawers-${suite.code}`} suite={suite} />
          <BookingCapsule
            suite={suite}
            suites={suites ?? []}
            stay={{ ...stay, guests }}
            onSuite={handleSuite}
            onStay={setStay}
            tab={<BookingTab suite={suite} stay={{ ...stay, guests }} today={todayInAthens()} />}
          />
        </>
      )}
    </main>
  );
}
