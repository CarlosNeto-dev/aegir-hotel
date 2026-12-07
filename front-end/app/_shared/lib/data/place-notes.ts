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
  SPA_HOURS,
  SUNSET_BAR,
  TASTING_AT,
} from "./hotel-info";
import { capitalize } from "./number-words";
import type { PlaceId } from "./places";
import type { SuiteCode } from "./suite-details";

/*
 * A nota de cada acomodação. A capacidade não entra: ela é da API, e a
 * galeria e a TV aparecem antes (ou sem) o catálogo.
 */
const SUITE_TAILS: Record<SuiteCode, string> = {
  "suite-falesia": "café da manhã incluído",
  "suite-falesia-piscina": "só para adultos",
  "villa-enseada": "piscina infinita privativa",
  "villa-familia": "dois quartos, cada um com banho",
  "pavilhao-praia": "acesso direto à areia",
  "residencia-aegir": `anfitrião ${ALWAYS}`,
};

/* As mesmas notas, com a primeira letra maiúscula, prontas para PLACE_NOTES. */
const SUITE_NOTES = Object.fromEntries(
  Object.entries(SUITE_TAILS).map(([code, tail]) => [code, capitalize(tail)]),
) as Record<SuiteCode, string>;

/*
 * Uma linha útil por lugar: o que a pessoa precisa saber para usar. Os
 * horários não são escritos aqui: vêm de hotel-info.ts.
 */
export const PLACE_NOTES: Record<PlaceId, string> = {
  hotel: `Aberto o ano todo · check-in a partir das ${CHECK_IN}`,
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
