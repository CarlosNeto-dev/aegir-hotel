"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useModalFocus } from "@/app/_shared/lib/dialog/useModalFocus";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { formatPrice } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { holdScroll } from "@/app/_shared/lib/section-nav";
import { formatShortDate } from "../../booking-utils/booking-dates";
import { estimateTotal, pickDate, type Stay } from "../../booking-utils/booking-state";
import DatePopover, { type DateField } from "../DatePopover/DatePopover";
import GuestStepper from "../GuestStepper/GuestStepper";
import SuiteChooser from "../SuiteChooser/SuiteChooser";
import styles from "./BookingCapsule.module.scss";

type BookingCapsuleProps = {
  suite: SuiteView;
  suites: readonly SuiteView[];
  stay: Stay;
  onSuite: (code: string) => void;
  onStay: (stay: Stay) => void;
  /* A aba de reserva, que mora atrás da cápsula e sobe dela. */
  tab?: ReactNode;
};

type Open = "suite" | DateField | null;

const DATE_LABELS: Record<DateField, string> = { checkIn: "Chegada", checkOut: "Saída" };

/* A folha do celular fecha sozinha quando a tela passa a mostrar a cápsula inteira. */
const DESKTOP_QUERY = "(min-width: 880px)";

/*
 * As setas ← → andam entre os campos da cápsula, como numa barra de
 * ferramentas. É o caminho do controle remoto da TV, que só tem setas; no
 * teclado, o Tab continua funcionando igual.
 */
function moveBetweenFields(event: KeyboardEvent<HTMLDivElement>): void {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

  const fields = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-capsule-field]"));
  const index = fields.indexOf(event.target as HTMLElement);
  if (index === -1) return;

  const next = fields[index + (event.key === "ArrowRight" ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/*
 * A cápsula da estadia: a suíte, as datas e os hóspedes. O total não mora
 * aqui: ele só existe quando a estadia é válida, e aparece na aba de reserva
 * (BookingTab), junto do botão. Antes disso, nenhum preço na página.
 * Só um popover abre por vez (open). O foco volta ao campo que abriu quando
 * a pessoa fecha com Esc; com Tab ou clique fora ele já está em outro lugar.
 *
 * No celular a cápsula não cabe: embaixo fica uma barra com "Sua estadia"
 * (o nome já é o título da página), as noites e o total (só com a estadia
 * escolhida) e "Ajustar", que abre os
 * mesmos campos numa folha (um dialog modal). O corte é o do header
 * (below-header-desktop), decidido só no CSS; aqui só mora o estado da folha.
 */
export default function BookingCapsule({ suite, suites, stay, onSuite, onStay, tab }: BookingCapsuleProps) {
  const [open, setOpen] = useState<Open>(null);
  const [sheet, setSheet] = useState(false);
  const fields = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const layer = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const closeSheetButton = useRef<HTMLButtonElement>(null);
  const adjustButton = useRef<HTMLButtonElement>(null);
  const guestsId = useId();
  const sheetTitleId = useId();

  const estimate = estimateTotal(stay, suite.nightlyRate);
  const closeSheet = useCallback(() => {
    setSheet(false);
    setOpen(null);
  }, []);

  // No celular a aba sobe acima dos campos, dentro da folha: o Tab fica preso
  // na folha inteira (a aba e os campos), para o "Segure para reservar" estar
  // ao alcance do teclado.
  useModalFocus({
    open: sheet,
    root: layer,
    panel: layer,
    initial: closeSheetButton,
    onClose: closeSheet,
    returnFocus: () => adjustButton.current,
  });

  useEffect(() => {
    if (!sheet) return;
    holdScroll(true);

    const query = window.matchMedia(DESKTOP_QUERY);
    const closeOnDesktop = (event: MediaQueryListEvent) => event.matches && closeSheet();
    query.addEventListener("change", closeOnDesktop);

    return () => {
      holdScroll(false);
      query.removeEventListener("change", closeOnDesktop);
    };
  }, [sheet, closeSheet]);

  // Na folha, o calendário (ou a lista) abre embaixo do campo e, num celular
  // baixo, passava da borda: a folha rola até ele.
  useEffect(() => {
    if (!sheet || !open) return;
    popover.current?.scrollIntoView({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [sheet, open]);

  function close(returnFocus: boolean): void {
    const field = open;
    setOpen(null);
    if (returnFocus && field) fields.current[field]?.focus();
  }

  /* O clique no campo que já está aberto fecha o popover, em vez de reabrir. */
  function toggle(field: Exclude<Open, null>): void {
    setOpen((current) => (current === field ? null : field));
  }

  /* Sem isso, o mousedown tira o foco do popover, ele fecha e o clique o reabre. */
  function keepOpen(event: MouseEvent, field: Exclude<Open, null>): void {
    if (open === field) event.preventDefault();
  }

  function handleSuite(code: string): void {
    setOpen(null);
    fields.current.suite?.focus();
    if (code !== suite.code) onSuite(code);
  }

  /* Escolhida só a chegada, o calendário passa para a saída sem fechar. */
  function handleDate(field: DateField, day: string): void {
    const next = pickDate(stay, field, day);
    onStay(next);

    if (next.checkIn && next.checkOut) {
      setOpen(null);
      fields.current.checkOut?.focus();
    } else {
      setOpen("checkOut");
    }
  }

  return (
    <>
      <div className={styles.bar}>
        <p className={styles.barText}>
          <span className={styles.label}>Sua estadia</span>
          <span className={styles.rate}>
            {estimate
              ? `${estimate.nights} ${estimate.nights === 1 ? "noite" : "noites"} · ${formatPrice(estimate.total)}`
              : "Escolha as datas"}
          </span>
        </p>
        <button
          ref={adjustButton}
          type="button"
          className={styles.adjust}
          aria-haspopup="dialog"
          aria-expanded={sheet}
          onClick={() => setSheet(true)}
        >
          Ajustar
        </button>
      </div>

      <div className={styles.dock}>
        <div className={styles.anchor}>
          <div
            ref={layer}
            className={styles.layer}
            data-sheet={sheet || undefined}
            role={sheet ? "dialog" : undefined}
            aria-modal={sheet || undefined}
            aria-labelledby={sheet ? sheetTitleId : undefined}
          >
            <div className={styles.backdrop} aria-hidden="true" onClick={closeSheet} />

            {tab && <div className={styles.tab}>{tab}</div>}

            <div
              className={styles.root}
              data-theme-piece=""
              role={sheet ? undefined : "group"}
              aria-label={sheet ? undefined : "Sua reserva"}
              onKeyDown={moveBetweenFields}
            >
              <div className={styles.sheetHead}>
                <h2 id={sheetTitleId} className={styles.sheetTitle}>
                  Sua reserva
                </h2>
                <button ref={closeSheetButton} type="button" className={styles.sheetClose} onClick={closeSheet}>
                  Fechar
                </button>
              </div>

              <div className={styles.field}>
                <button
                  ref={(node) => {
                    fields.current.suite = node;
                  }}
                  type="button"
                  className={styles.suite}
                  data-capsule-field
                  aria-haspopup="listbox"
                  aria-expanded={open === "suite"}
                  onMouseDown={(event) => keepOpen(event, "suite")}
                  onClick={() => toggle("suite")}
                >
                  <span className={styles.label}>Suíte</span>
                  <span className={styles.name}>{suite.name}</span>
                </button>

                {open === "suite" && (
                  <div ref={popover} className={styles.popover} data-align="start">
                    <SuiteChooser suites={suites} current={suite.code} onPick={handleSuite} onClose={close} />
                  </div>
                )}
              </div>

              <div className={styles.dates}>
                {(["checkIn", "checkOut"] as const).map((field) => (
                  <button
                    key={field}
                    ref={(node) => {
                      fields.current[field] = node;
                    }}
                    type="button"
                    className={styles.date}
                    data-capsule-field
                    aria-haspopup="dialog"
                    aria-expanded={open === field}
                    onMouseDown={(event) => keepOpen(event, field)}
                    onClick={() => toggle(field)}
                  >
                    <span className={styles.label}>{DATE_LABELS[field]}</span>
                    <span className={styles.value} data-empty={stay[field] ? undefined : ""}>
                      {stay[field] ? formatShortDate(stay[field]) : "Escolher"}
                    </span>
                  </button>
                ))}

                {/* Sem key: da chegada para a saída é o mesmo calendário, que segue aberto no mesmo mês. */}
                {(open === "checkIn" || open === "checkOut") && (
                  <div ref={popover} className={styles.popover}>
                    <DatePopover
                      field={open}
                      stay={stay}
                      today={todayInAthens()}
                      onPick={(day) => handleDate(open, day)}
                      onClose={close}
                    />
                  </div>
                )}
              </div>

              <div className={styles.guests}>
                <span id={guestsId} className={styles.label}>
                  Hóspedes
                </span>
                <GuestStepper
                  value={stay.guests}
                  max={suite.capacity}
                  labelId={guestsId}
                  onChange={(guests) => onStay({ ...stay, guests })}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
