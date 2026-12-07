"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { todayInAthens } from "@/app/_shared/lib/dates";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import DatePopover, { type DateField } from "@/app/acomodacoes/[codigo]/booking-layout/DatePopover/DatePopover";
import GuestStepper from "@/app/acomodacoes/[codigo]/booking-layout/GuestStepper/GuestStepper";
import SuiteChooser from "@/app/acomodacoes/[codigo]/booking-layout/SuiteChooser/SuiteChooser";
import { formatShortDate } from "@/app/acomodacoes/[codigo]/booking-utils/booking-dates";
import { canBook, pickDate, type Stay } from "@/app/acomodacoes/[codigo]/booking-utils/booking-state";
import styles from "./TvBookingPanel.module.scss";

type TvBookingPanelProps = {
  suite: SuiteView;
  suites: readonly SuiteView[];
  stay: Stay;
  onSuite: (code: string) => void;
  onStay: (stay: Stay) => void;
  /* A aba de reserva (a pílula "Segure OK"), que no painel mora embaixo das linhas. */
  tab: ReactNode;
};

type Open = "suite" | DateField | null;

const DATE_LABELS: Record<DateField, string> = { checkIn: "Chegada", checkOut: "Saída" };

const HINT = "Escolha as datas para ver o total.";

/*
 * O painel "Sua reserva" da TV (mockup A): as mesmas escolhas da cápsula do
 * computador, uma por linha, para o controle andar com ▲ ▼. A suíte, a
 * chegada, a saída e os hóspedes; embaixo, a pílula de reserva quando a
 * estadia vale e, antes disso, só o aviso (nenhum preço). O calendário e a
 * lista são os mesmos componentes da cápsula, abertos ao lado do painel; o
 * calendário é um só para as duas datas, como lá.
 */
export default function TvBookingPanel({ suite, suites, stay, onSuite, onStay, tab }: TvBookingPanelProps) {
  const [open, setOpen] = useState<Open>(null);
  const rows = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const titleId = useId();
  const guestsId = useId();

  const ready = canBook(stay, suite.capacity, todayInAthens());

  function close(returnFocus: boolean): void {
    const field = open;
    setOpen(null);
    if (returnFocus && field) rows.current[field]?.focus();
  }

  function handleSuite(code: string): void {
    setOpen(null);
    rows.current.suite?.focus();
    if (code !== suite.code) onSuite(code);
  }

  /* Escolhida só a chegada, o calendário passa para a saída sem fechar. */
  function handleDate(field: DateField, day: string): void {
    const next = pickDate(stay, field, day);
    onStay(next);

    if (next.checkIn && next.checkOut) {
      setOpen(null);
      rows.current.checkOut?.focus();
    } else {
      setOpen("checkOut");
    }
  }

  function row(field: Exclude<Open, null>, label: string, value: ReactNode, empty = false): ReactNode {
    return (
      <button
        ref={(node) => {
          rows.current[field] = node;
        }}
        type="button"
        className={styles.row}
        data-tv-row=""
        data-tv-start={field === "suite" ? "" : undefined}
        aria-haspopup={field === "suite" ? "listbox" : "dialog"}
        aria-expanded={open === field}
        onClick={() => setOpen((current) => (current === field ? null : field))}
      >
        <span className={styles.label} data-row-label="">
          {label}
        </span>
        <span className={field === "suite" ? styles.name : styles.value} data-empty={empty || undefined}>
          {value}
        </span>
        <span className={styles.chevron} aria-hidden="true">
          ›
        </span>
      </button>
    );
  }

  return (
    <section className={styles.root} data-theme-piece="" aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Sua reserva
      </h2>

      <div className={styles.rows}>
        {row("suite", "Suíte", suite.name)}
        {(["checkIn", "checkOut"] as const).map((field) => (
          <div key={field} className={styles.slot}>
            {row(field, DATE_LABELS[field], stay[field] ? formatShortDate(stay[field]) : "Escolher", !stay[field])}
          </div>
        ))}

        <div className={styles.guests} data-tv-row="">
          <span id={guestsId} className={styles.label} data-row-label="">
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

      {open === "suite" && (
        <div className={styles.popover}>
          <SuiteChooser suites={suites} current={suite.code} onPick={handleSuite} onClose={close} />
        </div>
      )}

      {/* Sem key: da chegada para a saída é o mesmo calendário, que segue aberto no mesmo mês. */}
      {(open === "checkIn" || open === "checkOut") && (
        <div className={styles.popover}>
          <DatePopover
            field={open}
            stay={stay}
            today={todayInAthens()}
            onPick={(day) => handleDate(open, day)}
            onClose={close}
          />
        </div>
      )}

      <div className={styles.book}>{ready ? tab : <p className={styles.hint}>{HINT}</p>}</div>
    </section>
  );
}
