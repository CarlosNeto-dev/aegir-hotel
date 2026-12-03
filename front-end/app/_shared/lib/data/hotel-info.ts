import type { PlaceId } from "./places";

/*
 * As informações práticas do hotel, num lugar só. Cada número mora numa
 * constante, e os textos (aqui, em places.ts e em suite-details.ts) leem
 * dela: mudar o horário do check-in muda todas as frases juntas.
 */

export type InfoRow = readonly [label: string, value: string];

export const SEASON = "abril a outubro";
export const CHECK_IN = "15h";
export const CHECK_OUT = "12h";
export const MIN_NIGHTS = 3;
export const CANCEL_DAYS = 30;
export const AIRPORT_DRIVE_MIN = 15;
export const PORT_DRIVE_MIN = 15;
export const POOL_LENGTH_M = 35;
export const SPA_ROOMS = 9;
/* Unidades da Suíte Falésia adaptadas, sem degraus. */
export const ADAPTED_UNITS = 4;

export const PLACE_LINE = "Costa sudoeste de Milos · Cíclades, Grécia";

export const ADDRESS = {
  street: "Costa sudoeste de Milos",
  area: "perto de Kipos",
  region: "Cíclades, Grécia",
} as const;

export const CONTACT = {
  email: "reservas@aegir.hotel",
  phone: "+30 2287 000 000",
  instagram: "@aegirhotel",
} as const;

export const STAY: readonly InfoRow[] = [
  ["Check-in", `a partir das ${CHECK_IN}`],
  ["Check-out", `até as ${CHECK_OUT}`],
  ["Café da manhã", "incluído em todas as categorias"],
  ["Estadia mínima", `${MIN_NIGHTS} noites em julho e agosto`],
];

export const ARRIVAL: readonly InfoRow[] = [
  ["De avião", `Atenas–Milos em cerca de 40 min, mais ${AIRPORT_DRIVE_MIN} min de carro`],
  ["De helicóptero", "cerca de 50 min de Atenas até o heliponto"],
  ["De barco", `ferry até o porto de Adamas, mais ${PORT_DRIVE_MIN} min de carro`],
  ["Transfer", "do aeroporto ou do porto, sob reserva"],
];

export const HOURS: readonly InfoRow[] = [
  ["Anfitriões", "24 horas"],
  ["Restaurante do dia", "7h às 22h30 · café da manhã até as 11h"],
  ["Beach Club da Enseada", "almoço das 12h às 17h"],
  ["Restaurante de assinatura", "jantar das 19h às 23h"],
  ["Bar do Pôr do Sol", "17h à 1h"],
  ["Adega", "degustação às 18h · jantar sob reserva"],
  ["Piscina principal", "7h às 21h"],
  ["Spa Termal", "9h às 21h, com hora marcada"],
  ["Casa do Mar", "10h às 18h"],
  ["Serviço de quarto", "24 horas"],
];

export const POLICIES: readonly InfoRow[] = [
  ["Temporada", `aberto de ${SEASON}`],
  ["Cancelamento", `sem custo até ${CANCEL_DAYS} dias antes da chegada`],
  ["Crianças", "bem-vindas; a Suíte Falésia com Piscina é só para adultos"],
  ["Acessibilidade", `${ADAPTED_UNITS} unidades da Suíte Falésia adaptadas e rotas sem degraus pelo funicular`],
  ["Antes ou depois", "lounge e vestiário para quem chega cedo ou sai tarde"],
];

/* Uma linha útil por lugar: o que a pessoa precisa saber para usar. */
export const PLACE_NOTES: Record<PlaceId, string> = {
  hotel: `Aberto de ${SEASON} · check-in a partir das ${CHECK_IN}`,
  arrival: `${AIRPORT_DRIVE_MIN} min de carro do aeroporto de Milos · heliponto e píer`,
  lobby: "Anfitriões 24 horas · check-in feito na suíte",
  pool: "Aberta das 7h às 21h · toalhas no deck",
  restaurant: "Jantar das 19h às 23h · reserva recomendada",
  spa: "9h às 21h · tratamentos com hora marcada",
  lookout: "Bar do Pôr do Sol · das 17h à 1h",
  "suite-falesia": "Para 2 adultos + 1 berço · café da manhã incluído",
  "suite-falesia-piscina": "Para 2 adultos · só para adultos",
  "villa-enseada": "Até 3 hóspedes · piscina infinita privativa",
  "villa-familia": "Até 5 hóspedes · dois quartos, cada um com banho",
  "pavilhao-praia": "Para 2 adultos · acesso direto à areia",
  "residencia-aegir": "Até 6 hóspedes · anfitrião 24 horas",
  "beach-club": "Almoço das 12h às 17h · serviço de praia das 9h às 19h",
  "all-day": "Café da manhã das 7h às 11h · incluído",
  cellar: "Degustação às 18h · jantar privativo sob reserva",
  "casa-do-mar": "Aberta das 10h às 18h · visita guiada às 17h",
  terraces: "Onde ficam as suítes e as vilas",
  aerial: "Funicular do topo à praia, sem degraus",
};
