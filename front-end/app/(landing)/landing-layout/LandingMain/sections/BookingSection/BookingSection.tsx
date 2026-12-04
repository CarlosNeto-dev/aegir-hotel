"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { ADDRESS, CONTACT, STAY } from "@/app/_shared/lib/data/hotel-info";
import styles from "./BookingSection.module.scss";

type BookingSectionProps = {
  catalog: AccommodationTypesResult;
  /* O código do tipo de acomodação escolhido. */
  code: string;
  onCodeChange: (code: string) => void;
};

const GUEST_OPTIONS = [
  "1 adulto",
  "2 adultos",
  "2 adultos + 1 criança",
  "Família (4)",
  "Família (5)",
] as const;

const STAY_INFO = [
  ["Endereço", `${ADDRESS.street}, ${ADDRESS.area}`],
  STAY[0],
  ["Reservas", CONTACT.email],
  STAY[1],
] as const;

const DAY_MS = 86_400_000;
const DAYS_AHEAD = 14;
const DEFAULT_NIGHTS = 4;

function toInputDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

function countNights(checkIn: string, checkOut: string) {
  if (!checkIn || !checkOut) return 0;
  return Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY_MS);
}

/* O que o campo "Suíte" mostra quando o catálogo não tem tipos para listar. */
function emptyOption({ data, error, loading }: AccommodationTypesResult) {
  if (loading) return "Carregando…";
  if (error) return "Indisponível no momento";
  return data?.length === 0 ? "Nenhuma disponível" : "";
}

export default function BookingSection({
  catalog,
  code,
  onCodeChange,
}: BookingSectionProps) {
  const formId = useId();
  const { guest } = useAuth();
  const { open } = usePanels();
  const [today, setToday] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const now = new Date();
    setToday(toInputDate(now));
    setCheckIn(toInputDate(addDays(now, DAYS_AHEAD)));
    setCheckOut(toInputDate(addDays(now, DAYS_AHEAD + DEFAULT_NIGHTS)));
  }, []);

  const types = catalog.data ?? [];
  const type = types.find((item) => item.code === code);
  /* O check-out mais cedo possível é o dia seguinte ao check-in (pelo menos uma noite). */
  const firstCheckOut = checkIn
    ? toInputDate(addDays(new Date(`${checkIn}T12:00`), 1))
    : today;
  const nights = countNights(checkIn, checkOut);
  const hasEstimate = nights > 0 && type !== undefined;

  function handleCheckIn(value: string) {
    setCheckIn(value);
    if (countNights(value, checkOut) < 1 && value) {
      setCheckOut(toInputDate(addDays(new Date(`${value}T12:00`), 1)));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!type) return;

    if (nights < 1) {
      setStatus("Escolha um check-out depois do check-in.");
      return;
    }

    if (!guest) {
      setStatus("Entre na sua conta para continuar. As datas ficam guardadas aqui.");
      open("account");
      return;
    }

    setStatus(
      `Pedido montado: ${nights} ${nights === 1 ? "noite" : "noites"} na ${type.name}, total estimado de ${formatPrice(nights * type.nightlyRate)}. O pagamento online chega em breve.`,
    );
  }

  return (
    <section
      id="reserva"
      className={styles.root}
      aria-labelledby="booking-title"
    >
      <div className={styles.intro}>
        <span className={styles.kicker}>Reserva</span>
        <h2 id="booking-title" className={styles.headline}>
          Sua estadia <em>começa aqui.</em>
        </h2>
        <p className={styles.lead}>
          Escolha as datas e a suíte. Você vê o valor total antes de pagar, e
          o cancelamento é sem custo até 72 horas antes da chegada.
        </p>
        <dl className={styles.info}>
          {STAY_INFO.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor={`${formId}-in`}>Check-in</label>
          <input
            id={`${formId}-in`}
            type="date"
            name="checkIn"
            min={today}
            value={checkIn}
            onChange={(event) => handleCheckIn(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-out`}>Check-out</label>
          <input
            id={`${formId}-out`}
            type="date"
            name="checkOut"
            min={firstCheckOut}
            value={checkOut}
            onChange={(event) => setCheckOut(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-guests`}>Hóspedes</label>
          <select id={`${formId}-guests`} name="guests" defaultValue={GUEST_OPTIONS[1]}>
            {GUEST_OPTIONS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${formId}-suite`}>Suíte</label>
          <select
            id={`${formId}-suite`}
            name="suite"
            value={code}
            disabled={types.length === 0}
            onChange={(event) => onCodeChange(event.target.value)}
          >
            {types.length === 0 && <option value="">{emptyOption(catalog)}</option>}
            {types.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name} · {formatPrice(item.nightlyRate)}
              </option>
            ))}
          </select>
        </div>

        <div className={`${styles.field} ${styles.full}`}>
          <label htmlFor={`${formId}-name`}>Nome</label>
          <input
            key={guest?.name ?? "guest"}
            id={`${formId}-name`}
            type="text"
            name="name"
            autoComplete="name"
            defaultValue={guest?.name ?? ""}
          />
        </div>

        <div className={styles.estimate} aria-live="polite">
          <div className={styles.estimateText}>
            <span>Estimativa</span>
            <small>
              {hasEstimate
                ? `${nights} ${nights === 1 ? "noite" : "noites"} na ${type.name} · ${formatPrice(type.nightlyRate)} por noite`
                : "Escolha as datas"}
            </small>
          </div>
          <b className={styles.total}>
            {hasEstimate ? formatPrice(nights * type.nightlyRate) : "—"}
          </b>
        </div>

        <div className={styles.actions}>
          <button type="submit" className={styles.submit} disabled={!type}>
            Ver disponibilidade
          </button>
        </div>

        <p className={styles.status} role="status">
          {status}
        </p>
      </form>
    </section>
  );
}
