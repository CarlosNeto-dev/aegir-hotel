"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { usePhoneHeader } from "@/app/_shared/lib/device/usePhoneHeader";
import { useModalFocus } from "@/app/_shared/lib/dialog/useModalFocus";
import { todayInAthens } from "@/app/_shared/lib/dates";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { plural } from "@/app/_shared/lib/data/number-words";
import { formatPrice } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { holdScroll } from "@/app/_shared/lib/section-nav";
import { formatStayRange } from "@/app/_shared/booking/booking-utils/booking-dates";
import { estimateTotal, nextDateStep, pickDate, type Stay } from "@/app/_shared/booking/booking-utils/booking-state";
import DatePopover, { type DateField } from "@/app/_shared/booking/DatePopover/DatePopover";
import GuestStepper from "@/app/_shared/booking/GuestStepper/GuestStepper";
import SuiteChooser from "@/app/_shared/booking/SuiteChooser/SuiteChooser";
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

/* O popover aberto: a lista de suítes, o calendário ou nenhum. */
type Open = "suite" | "dates" | null;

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
 * A cápsula da estadia: a suíte, as datas (um campo só, "Datas": o
 * calendário escolhe a chegada e depois a saída) e os hóspedes. O total não
 * mora aqui: ele só existe quando a estadia é válida, e aparece na aba de
 * reserva (BookingTab), junto do botão. Antes disso, nenhum preço na página.
 * Só um popover abre por vez (open). O foco volta ao campo que abriu quando
 * a pessoa fecha com Esc; com Tab ou clique fora ele já está em outro lugar.
 *
 * No celular a cápsula não cabe: embaixo fica uma barra com "Sua estadia"
 * (o nome já é o título da página), as noites e o total (só com a estadia
 * escolhida) e "Ajustar", que abre os mesmos campos numa folha (um dialog
 * modal). O corte é o do header (below-header-desktop), decidido só no CSS;
 * aqui só mora o estado da folha.
 */
export default function BookingCapsule({ suite, suites, stay, onSuite, onStay, tab }: BookingCapsuleProps) {
  const [open, setOpen] = useState<Open>(null);
  const [step, setStep] = useState<DateField>("checkIn");
  const [sheet, setSheet] = useState(false);
  const phone = usePhoneHeader();
  const wasPhone = useRef(phone);
  const fields = useRef<Partial<Record<Exclude<Open, null>, HTMLButtonElement | null>>>({});
  const layer = useRef<HTMLDivElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const closeSheetButton = useRef<HTMLButtonElement>(null);
  const adjustButton = useRef<HTMLButtonElement>(null);
  const guestsId = useId();
  const sheetTitleId = useId();

  const estimate = estimateTotal(stay, suite.nightlyRate);
  const range = formatStayRange(stay);
  const closeSheet = useCallback(() => {
    setSheet(false);
    setOpen(null);
  }, []);

  /*
   * No celular a aba sobe acima dos campos, dentro da folha: o Tab fica preso
   * na folha inteira (a aba e os campos), para o "Segure para reservar" estar
   * ao alcance do teclado.
   */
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

    return () => holdScroll(false);
  }, [sheet]);

  /*
   * A folha do celular fecha sozinha quando a tela passa a mostrar a cápsula
   * inteira: na virada do celular para o computador (o mesmo corte do
   * header, usePhoneHeader), não a cada desenho.
   */
  useEffect(() => {
    if (wasPhone.current && !phone && sheet) closeSheet();
    wasPhone.current = phone;
  }, [sheet, phone, closeSheet]);

  /*
   * Na folha, o calendário (ou a lista) abre embaixo do campo e, num celular
   * baixo, passava da borda: a folha rola até ele.
   */
  useEffect(() => {
    if (!sheet || !open) return;
    popover.current?.scrollIntoView({ block: "nearest", behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [sheet, open]);

  /* Fecha o popover aberto; com Esc (returnFocus), o foco volta ao campo dele. */
  function close(returnFocus: boolean): void {
    const field = open;
    setOpen(null);
    if (returnFocus && field) fields.current[field]?.focus();
  }

  /* O clique no campo que já está aberto fecha o popover; as datas abrem sempre pela chegada. */
  function toggle(field: Exclude<Open, null>): void {
    setOpen((current) => (current === field ? null : field));
    if (field === "dates") setStep("checkIn");
  }

  /* Sem isso, o mousedown tira o foco do popover, ele fecha e o clique o reabre. */
  function keepOpen(event: MouseEvent, field: Exclude<Open, null>): void {
    if (open === field) event.preventDefault();
  }

  /* Escolher fecha a lista e devolve o foco ao campo; a suíte de agora não muda nada. */
  function handleSuite(code: string): void {
    setOpen(null);
    fields.current.suite?.focus();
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
      fields.current.dates?.focus();
    }
  }

  return (
    <>
      <div className={styles.bar}>
        <p className={styles.barText}>
          <span className={styles.label}>Sua estadia</span>
          <span className={styles.rate}>
            {estimate
              ? `${plural(estimate.nights, "noite", "noites")} · ${formatPrice(estimate.total)}`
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
                <button
                  ref={(node) => {
                    fields.current.dates = node;
                  }}
                  type="button"
                  className={styles.date}
                  data-capsule-field
                  aria-haspopup="dialog"
                  aria-expanded={open === "dates"}
                  aria-label={range.label}
                  onMouseDown={(event) => keepOpen(event, "dates")}
                  onClick={() => toggle("dates")}
                >
                  <span className={styles.label}>Datas</span>
                  <span className={styles.value} data-empty={stay.checkIn ? undefined : ""}>
                    {range.text}
                  </span>
                </button>

                {/* Sem key: da chegada para a saída é o mesmo calendário, que segue aberto no mesmo mês. */}
                {open === "dates" && (
                  <div ref={popover} className={styles.popover}>
                    <DatePopover field={step} stay={stay} today={todayInAthens()} onPick={handleDate} onClose={close} />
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
