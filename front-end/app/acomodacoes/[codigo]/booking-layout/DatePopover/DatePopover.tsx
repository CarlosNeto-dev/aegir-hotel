"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { CHECK_IN, CHECK_OUT } from "@/app/_shared/lib/data/hotel-info";
import {
  addDays,
  formatMonth,
  formatShortDate,
  monthGrid,
  monthOf,
  nightsBetween,
} from "../../booking-utils/booking-dates";
import { dayDisabled, MAX_ADVANCE_DAYS, type Stay } from "../../booking-utils/booking-state";
import { keyTarget } from "../../booking-utils/calendar-keys";
import styles from "./DatePopover.module.scss";

export type DateField = "checkIn" | "checkOut";

type DatePopoverProps = {
  field: DateField;
  stay: Stay;
  today: string;
  onPick: (day: string) => void;
  /* returnFocus: o foco volta ao campo (Esc), ou já foi para outro lugar (Tab, clique). */
  onClose: (returnFocus: boolean) => void;
};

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
 */
export default function DatePopover({ field, stay, today, onPick, onClose }: DatePopoverProps) {
  const [focused, setFocused] = useState(() => firstFocus(field, stay, today));
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLTableElement>(null);
  const focusGrid = useRef(true);
  const monthId = useId();

  const month = monthOf(focused);
  const atFirstMonth = month <= monthOf(today);
  const atLastMonth = month >= monthOf(addDays(today, MAX_ADVANCE_DAYS));
  const nights = stay.checkIn && stay.checkOut ? nightsBetween(stay.checkIn, stay.checkOut) : 0;

  useEffect(() => {
    if (!focusGrid.current) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focused}"]`)?.focus({ preventScroll: true });
  }, [focused]);

  function goToMonth(delta: number): void {
    focusGrid.current = false;
    setFocused((day) => keyTarget(day, delta < 0 ? "PageUp" : "PageDown") ?? day);
  }

  function pick(day: string): void {
    if (!dayDisabled(field, day, stay, today)) onPick(day);
  }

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

  function handleKey(event: KeyboardEvent): void {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onClose(true);
  }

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
    >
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

      <table ref={grid} className={styles.grid} role="grid" aria-labelledby={monthId}>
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
                const between = Boolean(stay.checkIn && stay.checkOut && day > stay.checkIn && day < stay.checkOut);

                return (
                  <td
                    key={day}
                    data-day={day}
                    data-range={start ? "start" : end ? "end" : between ? "between" : undefined}
                    data-open-range={start && !stay.checkOut ? "" : undefined}
                    tabIndex={day === focused ? 0 : -1}
                    aria-selected={start || end}
                    aria-disabled={dayDisabled(field, day, stay, today) || undefined}
                    aria-label={`${formatShortDate(day)}${start ? ", chegada" : ""}${end ? ", saída" : ""}`}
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
        {nights > 0 && <b>{nights === 1 ? "1 noite" : `${nights} noites`}</b>}
      </p>
    </div>
  );
}
