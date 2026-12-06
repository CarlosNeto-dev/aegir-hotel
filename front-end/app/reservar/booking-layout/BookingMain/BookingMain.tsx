"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAccommodationTypes } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { withDetails, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import { scrollNow } from "@/app/_shared/lib/section-nav";
import { clampGuests, resolveSuite, type Stay } from "../../booking-utils/booking-state";
import { markSeen, panelOwners, wasSeen, type PanelId } from "../../booking-utils/panel-memory";
import BookingCapsule from "../BookingCapsule/BookingCapsule";
import BookingSection from "../BookingSection/BookingSection";
import DetailPanel from "../DetailPanel/DetailPanel";
import PanelContent, { amenityItems } from "../PanelContent/PanelContent";
import styles from "./BookingMain.module.scss";

const TEXT = {
  loading: "Carregando as suítes…",
  empty: "Nenhuma suíte disponível no momento.",
  error: "Não foi possível carregar as suítes.",
  retry: "Tentar novamente",
} as const;

/* A estadia começa sem datas: a página nunca escolhe dias pela pessoa. */
const START: Stay = { checkIn: null, checkOut: null, guests: 2 };

const PANEL_TITLES: Record<PanelId, string> = {
  amenities: "O que a suíte tem",
  rules: "Percurso e regras",
};

const PANEL_IDS = ["amenities", "rules"] as const;

/* O endereço de uma suíte nesta página. */
function suiteHref(code: string): string {
  return `/reservar?suite=${encodeURIComponent(code)}`;
}

/*
 * O que a região "status" anuncia. Ela fica sempre no HTML, mesmo vazia,
 * porque um leitor de tela só anuncia mudanças numa região que já existia.
 */
function statusText(loading: boolean, suites: readonly SuiteView[] | null): string {
  if (loading) return TEXT.loading;
  if (suites && suites.length === 0) return TEXT.empty;
  return "";
}

/* "02 / 03 · quarto": a seção na tela, o total e o ambiente da foto. */
function countText(index: number, suite: SuiteView): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const room = suite.photos[index]?.room;
  return `${pad(index + 1)} / ${pad(suite.photos.length)}${room ? ` · ${room}` : ""}`;
}

/*
 * A página de reserva: uma suíte por vez, em seções de foto de tela cheia,
 * com a cápsula da estadia fixa embaixo. A suíte fica no ?suite= (com
 * replaceState, para o Voltar sair da página e não andar pelas suítes); as
 * datas e os hóspedes ficam só aqui, então sobrevivem à troca de suíte.
 * Os painéis de detalhe abrem sozinhos quando a seção dona chega à tela,
 * até a pessoa fechar cada um no × (panel-memory.ts lembra disso). Uma
 * seção com dois painéis mostra só um aberto por vez, para a foto respirar.
 */
export default function BookingMain({ initialCode }: { initialCode: string | null }) {
  const { data, error, loading, retry } = useAccommodationTypes();
  const [code, setCode] = useState(initialCode);
  const [stay, setStay] = useState<Stay>(START);
  const [active, setActive] = useState(0);
  const [openPanels, setOpenPanels] = useState<Record<PanelId, boolean>>({ amenities: false, rules: false });
  const sections = useRef<(HTMLElement | null)[]>([]);

  const suites = useMemo(() => (data ? data.map(withDetails) : null), [data]);
  const suite = resolveSuite(suites ?? [], code);
  const guests = suite ? clampGuests(stay.guests, suite.capacity) : stay.guests;
  const status = statusText(loading, suites);
  const owners = panelOwners(suite?.photos.length ?? 0);

  useEffect(() => {
    if (!suite) return;
    const current = new URLSearchParams(window.location.search).get("suite");
    if (current !== suite.code) window.history.replaceState(null, "", suiteHref(suite.code));
  }, [suite]);

  useEffect(() => {
    if (!suite) return;
    sections.current.length = suite.photos.length;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { threshold: 0.5 },
    );

    sections.current.forEach((section) => section && observer.observe(section));
    return () => observer.disconnect();
  }, [suite]);

  useEffect(() => {
    if (!suite) return;

    const owned = PANEL_IDS.filter((id) => owners[id] === active);
    const first = owned.find((id) => !wasSeen(id));
    if (!first) return;
    setOpenPanels((current) => (owned.some((id) => current[id]) ? current : { ...current, [first]: true }));
  }, [suite, active, owners.amenities, owners.rules]);

  /* Um painel aberto por seção: abrir um recolhe o vizinho, sem marcá-lo como visto. */
  function openPanel(id: PanelId): void {
    setOpenPanels((current) => {
      const next = { ...current, [id]: true };
      for (const other of PANEL_IDS) if (other !== id && owners[other] === owners[id]) next[other] = false;
      return next;
    });
  }

  function closePanel(id: PanelId): void {
    markSeen(id);
    setOpenPanels((current) => ({ ...current, [id]: false }));
  }

  const handleSuite = useCallback(
    (next: string) => {
      const target = suites?.find((item) => item.code === next);
      if (!target) return;

      setCode(next);
      setStay((current) => ({ ...current, guests: clampGuests(current.guests, target.capacity) }));
      setActive(0);
      scrollNow(0);
    },
    [suites],
  );

  return (
    <main id="conteudo" className={styles.root} data-ready={suite ? "" : undefined}>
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
          {suite.photos.map((photo, index) => (
            <BookingSection
              key={`${suite.code}-${photo.src}`}
              ref={(node) => {
                sections.current[index] = node;
              }}
              suite={suite}
              photo={photo}
              index={index}
              panels={PANEL_IDS.filter((id) => owners[id] === index).map((id) => (
                <DetailPanel
                  key={id}
                  title={PANEL_TITLES[id]}
                  note={id === "amenities" ? `${amenityItems(suite).length} itens` : undefined}
                  open={openPanels[id]}
                  wide={id === "rules"}
                  onOpen={() => openPanel(id)}
                  onClose={() => closePanel(id)}
                >
                  <PanelContent id={id} suite={suite} />
                </DetailPanel>
              ))}
            />
          ))}

          <p className={styles.count} aria-hidden="true">
            <span>{countText(active, suite)}</span>
            <span className={styles.track}>
              <i style={{ width: `${100 / suite.photos.length}%`, translate: `${active * 100}% 0` }} />
            </span>
          </p>

          <BookingCapsule
            suite={suite}
            suites={suites ?? []}
            stay={{ ...stay, guests }}
            onSuite={handleSuite}
            onStay={setStay}
          />
        </>
      )}
    </main>
  );
}
