"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode, type TransitionEvent } from "react";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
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
  /* O pé do painel: o TvBooking guarda o nó para pôr ali o resumo da estadia. */
  footRef?: (node: HTMLDivElement | null) => void;
};

type Open = "suite" | DateField | null;

const DATE_LABELS: Record<DateField, string> = { checkIn: "Chegada", checkOut: "Saída" };

const HINT = "Escolha as datas para ver o total.";

/*
 * Se o fim da transição não chegar (um navegador de TV que não anima
 * grid-template-rows), o calendário sai mesmo assim: preso montado, ele faria
 * o Voltar achar que ainda há algo aberto.
 */
const CLOSE_FALLBACK_MS = 700;

/*
 * O painel "Sua reserva" da TV: as mesmas escolhas da cápsula do
 * computador, uma por linha, para o controle andar com ▲ ▼. A suíte, a
 * chegada, a saída e os hóspedes; embaixo, a pílula de reserva quando a
 * estadia vale e, antes disso, só o aviso (nenhum preço).
 * Chegada e Saída moram numa caixa, e o calendário abre em sanfona embaixo
 * delas, dentro do painel: de uma data para a outra a grade não pula de
 * lugar. Só a grade é o diálogo, então o controle ainda alcança as duas
 * linhas. A lista de suítes continua abrindo ao lado do painel.
 * calendar é o campo que a sanfona mostra: ele fica montado enquanto ela
 * fecha, para fechar animada.
 */
export default function TvBookingPanel({ suite, suites, stay, onSuite, onStay, tab, footRef }: TvBookingPanelProps) {
  const [open, setOpen] = useState<Open>(null);
  const [calendar, setCalendar] = useState<DateField | null>(null);
  const rows = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const titleId = useId();
  const guestsId = useId();

  const ready = canBook(stay, suite.capacity, todayInAthens());
  const dateOpen = open === "checkIn" || open === "checkOut";

  useEffect(() => {
    if (dateOpen || !calendar) return;
    if (prefersLessMotion()) {
      setCalendar(null);
      return;
    }
    const timer = window.setTimeout(() => setCalendar(null), CLOSE_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [dateOpen, calendar]);

  function toggle(field: Exclude<Open, null>): void {
    const next = open === field ? null : field;
    setOpen(next);
    if (next === "checkIn" || next === "checkOut") setCalendar(next);
  }

  /*
   * Com o texto Grande ou Maior o calendário não cabe na altura da TV e as
   * linhas rolam: o que ganha o foco do controle (uma linha, um dia) vem
   * para a vista. O calendário foca os dias com preventScroll.
   */
  function revealFocus(event: FocusEvent<HTMLDivElement>): void {
    event.target.scrollIntoView?.({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }

  /* A sanfona acabou de fechar: o calendário sai. */
  function handleClosed(event: TransitionEvent<HTMLDivElement>): void {
    if (event.target === event.currentTarget && !dateOpen) setCalendar(null);
  }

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
      setCalendar("checkOut");
    }
  }

  /*
   * Uma linha que abre a lista ou o calendário. O mousedown não leva o foco:
   * se levasse, o calendário perderia o foco e fecharia (onBlur), e o click
   * logo depois o abriria de novo; a sanfona retraía e voltava.
   */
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
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => toggle(field)}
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
    <section className={styles.root} data-theme-piece="" data-compact={dateOpen || undefined} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Sua reserva
      </h2>

      <div className={styles.rows} onFocus={revealFocus}>
        {row("suite", "Suíte", suite.name)}
        <div className={styles.dates} data-dates="" data-open={dateOpen || undefined}>
          {(["checkIn", "checkOut"] as const).map((field) => (
            <div key={field} className={styles.slot}>
              {row(field, DATE_LABELS[field], stay[field] ? formatShortDate(stay[field]) : "Escolher", !stay[field])}
            </div>
          ))}

          <div className={styles.accordion} data-accordion="" inert={!dateOpen} onTransitionEnd={handleClosed}>
            <div className={styles.fold}>
              {/* Sem key: da chegada para a saída é o mesmo calendário, que segue aberto no mesmo mês. */}
              {calendar && (
                <DatePopover
                  field={calendar}
                  stay={stay}
                  today={todayInAthens()}
                  onPick={(day) => handleDate(calendar, day)}
                  onClose={close}
                />
              )}
            </div>
          </div>
        </div>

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

      {/* Com a sanfona aberta o pé some, para as noites não aparecerem duas vezes. */}
      <div ref={footRef} className={styles.book} hidden={dateOpen}>
        {ready ? tab : <p className={styles.hint}>{HINT}</p>}
      </div>
    </section>
  );
}
