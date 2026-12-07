"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type ReactNode, type TransitionEvent } from "react";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import DatePopover, { type DateField } from "@/app/acomodacoes/[codigo]/booking-layout/DatePopover/DatePopover";
import GuestStepper from "@/app/acomodacoes/[codigo]/booking-layout/GuestStepper/GuestStepper";
import SuiteChooser from "@/app/acomodacoes/[codigo]/booking-layout/SuiteChooser/SuiteChooser";
import { formatStayRange } from "@/app/acomodacoes/[codigo]/booking-utils/booking-dates";
import { canBook, nextDateStep, pickDate, type Stay } from "@/app/acomodacoes/[codigo]/booking-utils/booking-state";
import styles from "./TvBookingPanel.module.scss";

type TvBookingPanelProps = {
  suite: SuiteView;
  suites: readonly SuiteView[];
  stay: Stay;
  onSuite: (code: string) => void;
  onStay: (stay: Stay) => void;
  /* O pé do painel: o TvBooking guarda o nó para o BookingTab pôr ali o resumo da estadia. */
  footRef: (node: HTMLDivElement | null) => void;
};

/* O que está aberto: a lista de suítes, o calendário ou nada. Um de cada vez. */
type Open = "suite" | "dates" | null;

/* O aviso do pé enquanto a estadia ainda não vale (nenhum preço antes disso). */
const HINT = "Escolha as datas para ver o total.";

/*
 * Se o fim da transição não chegar (um navegador de TV que não anima
 * grid-template-rows), o calendário sai mesmo assim: preso montado, ele faria
 * o Voltar achar que ainda há algo aberto.
 */
const CLOSE_FALLBACK_MS = 700;

/*
 * O painel "Sua reserva" da TV: as mesmas escolhas da cápsula do
 * computador, uma por linha, para o controle andar com ▲ ▼. A suíte, as
 * datas e os hóspedes; embaixo, o resumo da estadia quando ela vale (a
 * pílula de reserva fica no centro da tela, no TvBooking) e, antes disso,
 * só o aviso (nenhum preço).
 * As datas são um campo só: o calendário abre em sanfona embaixo dele, dentro
 * do painel, escolhe a chegada (step) e depois a saída, sem pular de lugar.
 * Só a grade é o diálogo, então o controle ainda alcança a linha. A lista de
 * suítes continua abrindo ao lado do painel. mounted segura o calendário
 * montado enquanto a sanfona fecha, para fechar animada.
 */
export default function TvBookingPanel({ suite, suites, stay, onSuite, onStay, footRef }: TvBookingPanelProps) {
  const [open, setOpen] = useState<Open>(null);
  const [step, setStep] = useState<DateField>("checkIn");
  const [mounted, setMounted] = useState(false);
  const rows = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const titleId = useId();
  const guestsId = useId();

  const ready = canBook(stay, suite.capacity, todayInAthens());
  const dateOpen = open === "dates";
  const range = formatStayRange(stay);

  /*
   * A sanfona fechou com o calendário ainda montado: com menos movimento ele
   * sai na hora; senão, sai no fim da transição (handleClosed) ou, se ela não
   * chegar, depois de CLOSE_FALLBACK_MS.
   */
  useEffect(() => {
    if (dateOpen || !mounted) return;
    if (prefersLessMotion()) {
      setMounted(false);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), CLOSE_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [dateOpen, mounted]);

  /* As datas abrem sempre pela chegada. */
  function toggle(field: Exclude<Open, null>): void {
    const next = open === field ? null : field;
    setOpen(next);
    if (next === "dates") {
      setStep("checkIn");
      setMounted(true);
    }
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
    if (event.target === event.currentTarget && !dateOpen) setMounted(false);
  }

  /* Fecha a lista ou o calendário; com returnFocus, o foco volta para a linha que o abriu. */
  function close(returnFocus: boolean): void {
    const field = open;
    setOpen(null);
    if (returnFocus && field) rows.current[field]?.focus();
  }

  /* Escolher na lista fecha a lista e devolve o foco à linha; a mesma suíte não troca nada. */
  function handleSuite(code: string): void {
    setOpen(null);
    rows.current.suite?.focus();
    if (code !== suite.code) onSuite(code);
  }

  /* Depois da chegada o mesmo calendário passa para a saída; escolhida a saída, fecha. */
  function handleDate(day: string): void {
    const next = pickDate(stay, step, day);
    const after = nextDateStep(step, day, next);
    onStay(next);

    if (after) {
      setStep(after);
    } else {
      setOpen(null);
      rows.current.dates?.focus();
    }
  }

  /*
   * Uma linha que abre a lista ou o calendário. O mousedown não leva o foco:
   * se levasse, o calendário perderia o foco e fecharia (onBlur), e o click
   * logo depois o abriria de novo; a sanfona retraía e voltava.
   */
  function row(field: Exclude<Open, null>, label: string, value: ReactNode, empty = false, name?: string): ReactNode {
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
        aria-label={name}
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
          {row("dates", "Datas", range.text, !stay.checkIn, range.label)}

          <div className={styles.accordion} data-accordion="" inert={!dateOpen} onTransitionEnd={handleClosed}>
            <div className={styles.fold}>
              {/* Sem key: da chegada para a saída é o mesmo calendário, que segue aberto no mesmo mês. */}
              {mounted && (
                <DatePopover field={step} stay={stay} today={todayInAthens()} onPick={handleDate} onClose={close} />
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
      <div className={styles.book} hidden={dateOpen}>
        {!ready && <p className={styles.hint}>{HINT}</p>}
        {/* Só o BookingTab escreve aqui (portal): o React não mistura os filhos dele com os do pé. */}
        <div ref={footRef} />
      </div>
    </section>
  );
}
