"use client";

import { useId, useRef, useState, type MouseEvent } from "react";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { formatPrice } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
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
};

type Open = "suite" | DateField | null;

const DATE_LABELS: Record<DateField, string> = { checkIn: "Chegada", checkOut: "Saída" };

/*
 * A cápsula de vidro embaixo da página: a suíte, as datas, os hóspedes e o
 * total estimado. Só um popover abre por vez (open). O foco volta ao campo
 * que abriu quando a pessoa fecha com Esc; com Tab ou clique fora ele já
 * está em outro lugar e fica lá.
 */
export default function BookingCapsule({ suite, suites, stay, onSuite, onStay }: BookingCapsuleProps) {
  const [open, setOpen] = useState<Open>(null);
  const fields = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const guestsId = useId();

  const estimate = estimateTotal(stay, suite.nightlyRate);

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
    <div className={styles.root} role="group" aria-label="Sua reserva">
      <div className={styles.field}>
        <button
          ref={(node) => {
            fields.current.suite = node;
          }}
          type="button"
          className={styles.suite}
          aria-haspopup="listbox"
          aria-expanded={open === "suite"}
          onMouseDown={(event) => keepOpen(event, "suite")}
          onClick={() => toggle("suite")}
        >
          <span className={styles.label}>Suíte</span>
          <span className={styles.name}>{suite.name}</span>
          <span className={styles.rate}>{formatPrice(suite.nightlyRate)} por noite</span>
        </button>

        {open === "suite" && (
          <div className={styles.popover} data-align="start">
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

        {(open === "checkIn" || open === "checkOut") && (
          <div className={styles.popover}>
            <DatePopover
              key={open}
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

      <p className={styles.total} aria-live="polite">
        <span className={styles.label}>
          {estimate ? `${estimate.nights} ${estimate.nights === 1 ? "noite" : "noites"}` : "Total estimado"}
        </span>
        <span className={styles.value} data-empty={estimate ? undefined : ""}>
          {estimate ? formatPrice(estimate.total) : "Escolha as datas"}
        </span>
      </p>
    </div>
  );
}
