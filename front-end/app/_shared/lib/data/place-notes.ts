import {
  AIRPORT_DRIVE_MIN,
  ALWAYS,
  BEACH_LUNCH,
  BEACH_SERVICE,
  BREAKFAST,
  CASA_DO_MAR_HOURS,
  CASA_DO_MAR_TOUR_AT,
  CHECK_IN,
  DINNER,
  hoursText,
  POOL_HOURS,
  SEASON,
  SPA_HOURS,
  SUNSET_BAR,
  TASTING_AT,
} from "./hotel-info";
import { capitalize } from "./number-words";
import type { PlaceId } from "./places";
import { SUITE_DETAILS, type SuiteCode, type SuiteDetails } from "./suite-details";

/* O que vem depois da capacidade na nota de cada acomodação. */
const SUITE_TAILS: Record<SuiteCode, string> = {
  "suite-falesia": "café da manhã incluído",
  "suite-falesia-piscina": "só para adultos",
  "villa-enseada": "piscina infinita privativa",
  "villa-familia": "dois quartos, cada um com banho",
  "pavilhao-praia": "acesso direto à areia",
  "residencia-aegir": `anfitrião ${ALWAYS}`,
};

/*
 * "Para 2 adultos · …" ou "Até 5 hóspedes · …": a capacidade sai do
 * capacityLabel de suite-details.ts, a mesma frase dos cartões.
 */
function suiteNote(details: SuiteDetails): string {
  const label = details.capacityLabel;
  const who = label.startsWith("até") ? capitalize(label) : `Para ${label}`;
  return `${who} · ${SUITE_TAILS[details.code as SuiteCode]}`;
}

const SUITE_NOTES = Object.fromEntries(
  SUITE_DETAILS.map((details) => [details.code, suiteNote(details)]),
) as Record<SuiteCode, string>;

/*
 * Uma linha útil por lugar: o que a pessoa precisa saber para usar. Horários
 * e capacidades não são escritos aqui: vêm de hotel-info.ts e de
 * suite-details.ts.
 */
export const PLACE_NOTES: Record<PlaceId, string> = {
  hotel: `Aberto de ${SEASON} · check-in a partir das ${CHECK_IN}`,
  arrival: `${AIRPORT_DRIVE_MIN} min de carro do aeroporto de Milos · heliponto e píer`,
  lobby: `Anfitriões ${ALWAYS} · check-in feito na suíte`,
  pool: `Aberta das ${hoursText(POOL_HOURS)} · toalhas no deck`,
  restaurant: `Jantar das ${hoursText(DINNER)} · reserva recomendada`,
  spa: `${hoursText(SPA_HOURS)} · tratamentos com hora marcada`,
  lookout: `Bar do Pôr do Sol · das ${hoursText(SUNSET_BAR)}`,
  ...SUITE_NOTES,
  "beach-club": `Almoço das ${hoursText(BEACH_LUNCH)} · serviço de praia das ${hoursText(BEACH_SERVICE)}`,
  "all-day": `Café da manhã das ${hoursText(BREAKFAST)} · incluído`,
  cellar: `Degustação às ${TASTING_AT} · jantar privativo sob reserva`,
  "casa-do-mar": `Aberta das ${hoursText(CASA_DO_MAR_HOURS)} · visita guiada às ${CASA_DO_MAR_TOUR_AT}`,
  terraces: "Onde ficam as suítes e as vilas",
  aerial: "Funicular do topo à praia, sem degraus",
};
