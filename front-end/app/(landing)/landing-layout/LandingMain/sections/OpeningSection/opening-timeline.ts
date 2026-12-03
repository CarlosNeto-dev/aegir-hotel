import { PLACE_LINE, POOL_LENGTH_M } from "@/app/_shared/lib/data/hotel-info";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { JOURNEY_PLACES } from "@/app/_shared/lib/data/places";
import type { TextPart } from "../../main-utils/VanishText/VanishText";

export const HERO_TEXT = {
  kicker: PLACE_LINE,
  lead: "Numa falésia voltada para o oeste, as suítes e vilas descem em terraços até uma enseada de areia clara, com o Spa Termal encaixado na rocha e o sol se pondo no mar.",
  facts: `Terraços do alto da falésia à areia · funicular até a praia · piscina principal de ${POOL_LENGTH_M} m com borda infinita`,
} as const;

export type OpeningMessage = {
  kicker: string;
  parts: readonly TextPart[];
  at: number;
  leave: number;
};

export const PLACE_START = 4.9;
export const PLACE_STEP = 2.7;
export const PLACES_LABEL = "places";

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

export const CLOSING_MESSAGE = {
  kicker: "Depois do percurso",
  parts: ["Agora, ", { accent: "onde dormir." }],
} as const satisfies Pick<OpeningMessage, "kicker" | "parts">;
