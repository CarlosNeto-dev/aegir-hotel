import { MONTH_NAMES } from "./dates";

/* Onde o hotel fica, em graus: Milos, nas Cíclades. */
export const MILOS = { lat: 36.73, lon: 24.43 };

const ZONE = "Europe/Athens";
const DEG = Math.PI / 180;

/* Os dias da semana, fixos como os meses, para o texto não variar com o navegador. */
const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

/* As partes de um instante no relógio de Atenas, em números. */
function athensParts(instant: Date): { year: number; month: number; date: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);

  return {
    year: value("year"),
    month: value("month"),
    date: value("day"),
    minutes: value("hour") * 60 + value("minute"),
  };
}

/*
 * Quantos minutos Atenas está à frente de UTC nesse dia: +120 no inverno,
 * +180 no verão. Lido do Intl ao meio-dia UTC (a troca de horário acontece
 * à 01:00 UTC), e não fixo, para o dia da troca já sair certo.
 */
function athensOffset(year: number, month: number, date: number): number {
  return athensParts(new Date(Date.UTC(year, month - 1, date, 12))).minutes - 12 * 60;
}

/*
 * O nascer e o pôr do sol de um dia AAAA-MM-DD, em minutos desde a
 * meia-noite no horário de Atenas. É a conta curta da NOAA (erro de 1 ou 2
 * minutos): a hora do meio-dia solar pela equação do tempo, e o quanto o sol
 * leva do horizonte até lá pela declinação. O zênite de 90,833° conta a
 * refração e o raio do sol, como as tabelas de nascer do sol.
 */
export function sunTimes(day: string, place: { lat: number; lon: number } = MILOS): { sunrise: number; sunset: number } {
  const [year, month, date] = day.split("-").map(Number);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const dayOfYear = (Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 1)) / 86_400_000 + 1;

  // O ano como ângulo (γ), ao meio-dia.
  const gamma = ((2 * Math.PI) / (leap ? 366 : 365)) * (dayOfYear - 1);

  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const declination =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const lat = place.lat * DEG;
  const cosHourAngle =
    Math.cos(90.833 * DEG) / (Math.cos(lat) * Math.cos(declination)) - Math.tan(lat) * Math.tan(declination);
  // Fora de [-1, 1] o sol não nasce ou não se põe; não acontece em Milos, mas o acos não vira NaN.
  const hourAngle = Math.acos(Math.min(1, Math.max(-1, cosHourAngle))) / DEG;

  const offset = athensOffset(year, month, date);
  const noon = 720 - 4 * place.lon - equationOfTime + offset;

  return { sunrise: Math.round(noon - 4 * hourAngle), sunset: Math.round(noon + 4 * hourAngle) };
}

/* Agora em Milos: o dia, os minutos desde a meia-noite e o dia por extenso. */
export type MilosNow = { day: string; minutes: number; weekday: string; dayLabel: string };

/*
 * O instante lido no relógio de Atenas, e não no do navegador, para o dia e a
 * hora serem os do hotel em qualquer fuso.
 */
export function milosNow(now: Date = new Date()): MilosNow {
  const { year, month, date, minutes } = athensParts(now);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
  const pad = (value: number) => String(value).padStart(2, "0");

  return {
    day: `${year}-${pad(month)}-${pad(date)}`,
    minutes,
    weekday,
    dayLabel: `${weekday}, ${date} ${MONTH_NAMES[month - 1].slice(0, 3).toLowerCase()}`,
  };
}

/* Minutos do dia como "HH:MM". */
export function clockText(minutes: number): string {
  const whole = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
}
