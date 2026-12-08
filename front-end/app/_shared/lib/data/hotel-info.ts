/*
 * As informações práticas do hotel, num lugar só. Cada número e cada horário
 * mora numa constante, e os textos (aqui, em places.ts, place-notes.ts e
 * suite-details.ts) leem dela: mudar o horário do check-in muda todas as
 * frases juntas.
 */

/* Uma linha das tabelas de informação (STAY, ARRIVAL, HOURS, POLICIES): rótulo e valor. */
export type InfoRow = readonly [label: string, value: string];

/* Um horário de funcionamento, da abertura ao fechamento. */
export type Opening = { readonly from: string; readonly to: string };

/*
 * O fuso do hotel. O "hoje", o relógio de Milos, o prazo de cancelamento e o
 * mês do cadastro contam neste relógio, o mesmo da API, e não no do
 * navegador de quem abre a página.
 */
export const HOTEL_ZONE = "Europe/Athens";

/*
 * A hora do check-in como número, porque o prazo de cancelamento conta a
 * partir dela; o texto "15h" sai daqui, para a frase e a conta nunca
 * discordarem.
 */
export const CHECK_IN_HOUR = 15;
export const CHECK_IN = `${CHECK_IN_HOUR}h`;
export const CHECK_OUT = "12h";
export const CANCEL_HOURS = 72;
export const AIRPORT_DRIVE_MIN = 15;
export const PORT_DRIVE_MIN = 15;
export const POOL_LENGTH_M = 35;
export const SPA_ROOMS = 9;
/* Unidades da Suíte Falésia adaptadas, sem degraus. */
export const ADAPTED_UNITS = 4;

/* Os anfitriões, o serviço de quarto e o anfitrião da Residência. */
export const ALWAYS = "24 horas";

/*
 * Os horários de cada lugar. A tabela de Horários (rodapé e TV) e as notas
 * dos lugares (place-notes.ts) escrevem as frases a partir deles.
 */
export const BREAKFAST = { from: "7h", to: "11h" } as const;
export const ALL_DAY = { from: "7h", to: "22h30" } as const;
export const BEACH_LUNCH = { from: "12h", to: "17h" } as const;
export const BEACH_SERVICE = { from: "9h", to: "19h" } as const;
export const DINNER = { from: "19h", to: "23h" } as const;
export const SUNSET_BAR = { from: "17h", to: "1h" } as const;
export const POOL_HOURS = { from: "7h", to: "21h" } as const;
export const SPA_HOURS = { from: "9h", to: "21h" } as const;
export const CASA_DO_MAR_HOURS = { from: "10h", to: "18h" } as const;
export const TASTING_AT = "18h";
export const CASA_DO_MAR_TOUR_AT = "17h";

/* "7h às 21h". Com 1h o artigo vai para o singular: "17h à 1h". */
export function hoursText({ from, to }: Opening): string {
  return `${from} ${to === "1h" ? "à" : "às"} ${to}`;
}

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
];

export const ARRIVAL: readonly InfoRow[] = [
  ["De avião", `Atenas–Milos em cerca de 40 min, mais ${AIRPORT_DRIVE_MIN} min de carro`],
  ["De helicóptero", "cerca de 50 min de Atenas até o heliponto"],
  ["De barco", `ferry até o porto de Adamas, mais ${PORT_DRIVE_MIN} min de carro`],
  ["Transfer", "do aeroporto ou do porto, sob reserva"],
];

export const HOURS: readonly InfoRow[] = [
  ["Anfitriões", ALWAYS],
  ["Restaurante do dia", `${hoursText(ALL_DAY)} · café da manhã até as ${BREAKFAST.to}`],
  ["Beach Club da Enseada", `almoço das ${hoursText(BEACH_LUNCH)}`],
  ["Restaurante de assinatura", `jantar das ${hoursText(DINNER)}`],
  ["Bar do Pôr do Sol", hoursText(SUNSET_BAR)],
  ["Adega", `degustação às ${TASTING_AT} · jantar sob reserva`],
  ["Piscina principal", hoursText(POOL_HOURS)],
  ["Spa Termal", `${hoursText(SPA_HOURS)}, com hora marcada`],
  ["Casa do Mar", hoursText(CASA_DO_MAR_HOURS)],
  ["Serviço de quarto", ALWAYS],
];

export const POLICIES: readonly InfoRow[] = [
  ["Cancelamento", `sem custo até ${CANCEL_HOURS} horas antes do check-in`],
  ["Crianças", "bem-vindas; a Suíte Falésia com Piscina é só para adultos"],
  ["Acessibilidade", `${ADAPTED_UNITS} unidades da Suíte Falésia adaptadas e rotas sem degraus pelo funicular`],
  ["Antes ou depois", "lounge e vestiário para quem chega cedo ou sai tarde"],
];
