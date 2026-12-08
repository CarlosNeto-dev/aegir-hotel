"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { CHECK_IN, CHECK_OUT } from "@/app/_shared/lib/data/hotel-info";
import { plural } from "@/app/_shared/lib/data/number-words";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import {
  addDays,
  formatMonth,
  formatShortDate,
  monthGrid,
  monthOf,
  nightsBetween,
} from "@/app/_shared/booking/booking-utils/booking-dates";
import { dayDisabled, MAX_ADVANCE_DAYS, type Stay } from "@/app/_shared/booking/booking-utils/booking-state";
import { keyTarget } from "@/app/_shared/booking/booking-utils/calendar-keys";
import styles from "./DatePopover.module.scss";

/* A ponta da estadia que o próximo toque no calendário escolhe. */
export type DateField = "checkIn" | "checkOut";

type DatePopoverProps = {
  field: DateField;
  stay: Stay;
  today: string;
  onPick: (day: string) => void;
  /* returnFocus: o foco volta ao campo (Esc), ou já foi para outro lugar (Tab, clique). */
  onClose: (returnFocus: boolean) => void;
};

/* O cabeçalho da grade: a letra que aparece e o nome inteiro (abbr) para o leitor de tela. */
const WEEKDAYS = [
  ["D", "Domingo"],
  ["S", "Segunda"],
  ["T", "Terça"],
  ["Q", "Quarta"],
  ["Q", "Quinta"],
  ["S", "Sexta"],
  ["S", "Sábado"],
] as const;

/*
 * O dia que recebe o foco ao abrir: o já escolhido; na saída sem data, o dia
 * seguinte à chegada; senão, hoje.
 */
function firstFocus(field: DateField, stay: Stay, today: string): string {
  const chosen = stay[field];
  if (chosen) return chosen;
  if (field === "checkOut" && stay.checkIn) return addDays(stay.checkIn, 1);
  return today;
}

/*
 * Na saída, o dia apontado (mouse ou foco do teclado) vira a ponta de uma
 * prévia do intervalo, antes do clique. Só vale um dia que pode ser a saída.
 */
function previewEnd(field: DateField, target: string | null, stay: Stay, today: string): string | null {
  if (field !== "checkOut" || !target || !stay.checkIn) return null;
  if (target <= stay.checkIn || dayDisabled(field, target, stay, today)) return null;
  return target;
}

/* A grade do mês em linhas de sete, com casas vazias completando a última. */
function weeks(month: string): (string | null)[][] {
  const cells = monthGrid(month);
  const rows: (string | null)[][] = [];

  for (let start = 0; start < cells.length; start += 7) {
    const row = cells.slice(start, start + 7);
    rows.push([...row, ...Array<null>(7 - row.length).fill(null)]);
  }

  return rows;
}

/*
 * O calendário da chegada ou da saída, no padrão Date Picker Dialog do
 * WAI-ARIA APG: uma grade com um só dia no Tab (tabindex móvel), setas,
 * Home/End e PageUp/PageDown (calendar-keys.ts), Enter ou Espaço para
 * escolher e Esc para fechar. As datas são AAAA-MM-DD, então comparar as
 * strings já compara os dias.
 *
 * É um calendário só para as duas datas (o campo "Datas"): quem o abre troca
 * o field de "checkIn" para "checkOut" sem remontá-lo, e o mês e o foco ficam
 * onde estão. A linha do alto diz qual ponta o próximo toque escolhe.
 */
export default function DatePopover({ field, stay, today, onPick, onClose }: DatePopoverProps) {
  const [focused, setFocused] = useState(() => firstFocus(field, stay, today));
  const [hovered, setHovered] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  const focusGrid = useRef(true);
  const monthId = useId();

  const month = monthOf(focused);
  const atFirstMonth = month <= monthOf(today);
  const atLastMonth = month >= monthOf(addDays(today, MAX_ADVANCE_DAYS));
  const preview = previewEnd(field, hovered ?? focused, stay, today);
  const shownEnd = preview ?? stay.checkOut;
  const nights = stay.checkIn && shownEnd ? nightsBetween(stay.checkIn, shownEnd) : 0;

  /* O foco do navegador segue o dia ativo, menos quando o mês mudou pelas setas do alto. */
  useEffect(() => {
    if (!focusGrid.current) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus({ preventScroll: true });
  }, [focused]);

  /* As setas do alto andam um mês, como PageUp e PageDown, e o foco fica no botão. */
  function goToMonth(delta: number): void {
    focusGrid.current = false;
    setFocused((day) => keyTarget(day, delta < 0 ? "PageUp" : "PageDown") ?? day);
  }

  /* O Tab segue o dia escolhido: depois da chegada o calendário continua aberto. */
  function pick(day: string): void {
    if (dayDisabled(field, day, stay, today)) return;
    focusGrid.current = true;
    setFocused(day);
    onPick(day);
  }

  /* Enter e Espaço escolhem o dia; as outras teclas da grade movem o foco (calendar-keys.ts). */
  function handleDayKey(event: KeyboardEvent, day: string): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(day);
      return;
    }

    const target = keyTarget(day, event.key);
    if (!target) return;
    event.preventDefault();
    focusGrid.current = true;
    setFocused(target);
  }

  /* Esc, ou o Voltar do controle da TV (isBackKey), fecha só o calendário. */
  function handleKey(event: KeyboardEvent): void {
    if (!isBackKey(event.nativeEvent)) return;
    event.preventDefault();
    event.stopPropagation();
    onClose(true);
  }

  /*
   * Um clique dentro do calendário que não é num dia não pode tirar o foco
   * dele: o Safari e o Firefox do Mac não dão foco ao botão clicado, o foco
   * iria para a página e o calendário fecharia nas setas do mês. O botão
   * recebe o foco à mão; um dia recebe pelo próprio clique.
   */
  function handleMouseDown(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest("[data-day]")) return;
    event.preventDefault();
    target.closest("button")?.focus({ preventScroll: true });
  }

  /* O foco saiu do calendário (Tab, clique fora): fecha, sem devolver o foco. */
  function handleBlur(event: FocusEvent): void {
    if (!root.current?.contains(event.relatedTarget as Node | null)) onClose(false);
  }

  return (
    <div
      ref={root}
      className={styles.root}
      role="dialog"
      aria-label={field === "checkIn" ? "Escolher a chegada" : "Escolher a saída"}
      onKeyDown={handleKey}
      onBlur={handleBlur}
      onMouseDown={handleMouseDown}
    >
      <p className={styles.step}>{field === "checkIn" ? "Escolha a chegada" : "Escolha a saída"}</p>

      <div className={styles.head}>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Mês anterior"
          aria-disabled={atFirstMonth || undefined}
          onClick={() => !atFirstMonth && goToMonth(-1)}
        >
          ‹
        </button>
        <p id={monthId} className={styles.month} aria-live="polite">
          {formatMonth(month)}
        </p>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Próximo mês"
          aria-disabled={atLastMonth || undefined}
          onClick={() => !atLastMonth && goToMonth(1)}
        >
          ›
        </button>
      </div>

      <table
        ref={grid}
        className={styles.grid}
        role="grid"
        aria-labelledby={monthId}
        onMouseLeave={() => setHovered(null)}
      >
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th key={long} scope="col" abbr={long}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks(month).map((row, index) => (
            <tr key={index}>
              {row.map((day, column) => {
                if (!day) return <td key={`blank-${column}`} />;

                const start = day === stay.checkIn;
                const end = day === stay.checkOut;
                const shownAsEnd = day === shownEnd;
                const between = Boolean(stay.checkIn && shownEnd && day > stay.checkIn && day < shownEnd);
                const inStay = Boolean(stay.checkIn && stay.checkOut && day > stay.checkIn && day < stay.checkOut);

                return (
                  <td
                    key={day}
                    data-day={day}
                    data-range={start ? "start" : shownAsEnd ? "end" : between ? "between" : undefined}
                    data-open-range={start && !shownEnd ? "" : undefined}
                    data-preview={day === preview && !end ? "" : undefined}
                    tabIndex={day === focused ? 0 : -1}
                    aria-selected={start || end}
                    aria-disabled={dayDisabled(field, day, stay, today) || undefined}
                    aria-label={`${formatShortDate(day)}${start ? ", chegada" : ""}${end ? ", saída" : ""}${inStay ? ", na estadia" : ""}`}
                    onMouseEnter={() => setHovered(day)}
                    onClick={() => pick(day)}
                    onKeyDown={(event) => handleDayKey(event, day)}
                  >
                    {Number(day.slice(8))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <p className={styles.foot}>
        <span>
          Check-in {CHECK_IN} · check-out {CHECK_OUT}
        </span>
        {nights > 0 && <b>{plural(nights, "noite", "noites")}</b>}
      </p>
    </div>
  );
}
