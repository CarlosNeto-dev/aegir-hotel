import { PLACE_LINE } from "@/app/_shared/lib/data/hotel-info";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { JOURNEY_PLACES } from "@/app/_shared/lib/data/places";
import type { TextPart } from "@/app/_shared/text/VanishText/VanishText";

/*
 * Uma frase da abertura e quando ela passa: `at` é quando entra e `leave`
 * quando começa a sair, em segundos da linha do tempo da cena.
 */
export type OpeningMessage = {
  kicker: string;
  parts: readonly TextPart[];
  at: number;
  leave: number;
};

/* O texto da primeira tela, junto da foto do hotel. */
export const HERO_TEXT = {
  kicker: PLACE_LINE,
  lead: "Numa falésia voltada para o oeste, as suítes e vilas descem em terraços até uma enseada de areia clara, com o Spa Termal encaixado na rocha e o sol se pondo no mar.",
} as const;

/*
 * Os lugares do percurso abrem um depois do outro: o primeiro em PLACE_START
 * e cada um PLACE_STEP segundos depois do anterior. PLACES_LABEL é o nome
 * do marco na linha do tempo que a âncora #percurso usa para achar o ponto
 * de chegada.
 */
export const PLACE_START = 4.9;
export const PLACE_STEP = 2.7;
export const PLACES_LABEL = "places";

/* As frases que passam no meio da roda antes dos lugares, em ordem. */
export const MESSAGES: readonly OpeningMessage[] = [
  {
    kicker: "Um hotel em fragmentos",
    parts: ["Cada pedaço guarda ", { accent: "um jeito diferente" }, " de chegar ao mar."],
    at: 1.2,
    leave: 2.0,
  },
  {
    kicker: "Do alto da falésia à enseada",
    parts: ["Cada terraço fica ", { accent: "um degrau" }, " mais perto da água."],
    at: 2.35,
    leave: 3.0,
  },
  {
    kicker: `${capitalize(numberWords(JOURNEY_PLACES.length))} lugares`,
    parts: ["Um percurso ", { accent: "da chegada ao pôr do sol." }],
    at: 3.65,
    leave: 4.7,
  },
];

/*
 * A frase depois do último lugar. Não tem tempos próprios: a cena a encaixa
 * logo depois dos lugares, quantos forem.
 */
export const CLOSING_MESSAGE = {
  kicker: "Depois do percurso",
  parts: ["Agora, ", { accent: "onde dormir." }],
} as const satisfies Pick<OpeningMessage, "kicker" | "parts">;
