import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { DAY_END, DAY_MOMENTS, DAY_START, formatHour } from "@/app/_shared/lib/data/day-moments";
import {
  ARRIVAL,
  CONTACT,
  HOURS,
  PLACE_LINE,
  POLICIES,
  STAY,
  type InfoRow,
} from "@/app/_shared/lib/data/hotel-info";
import { ISLAND, SPOTS } from "@/app/_shared/lib/data/island";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { PLACE_NOTES } from "@/app/_shared/lib/data/place-notes";
import {
  formatPrice,
  getPlace,
  HOTEL,
  JOURNEY_PLACES,
  photoSrc,
  type Place,
  type PlaceId,
} from "@/app/_shared/lib/data/places";

/*
 * O conteúdo da landing na TV, em dois níveis:
 * 1. as sete seções, num coverflow curvo;
 * 2. a página de uma seção: cada "fragmento" (lugar, tipo de acomodação,
 *    hora do dia, foto) com as mesmas informações da seção comum —
 *    descrição, destaques, números e a linha prática.
 * "A ilha" é a exceção: o cartão dela no arco é o mapa (visual "map") e a
 * página dela é o mapa em tela cheia (TvIsland), não foto e texto.
 * Tudo vem dos mesmos dados das seções normais; os tipos de acomodação vêm
 * do catálogo da API.
 */
export type TvItem = {
  id: string;
  label: string;
  kicker: string;
  /* Sem texto quando os fatos já são o conteúdo (Informações). */
  text?: string;
  /* O endereço pronto da foto: de public/photos (photoSrc) ou o foto_url da API. */
  src: string;
  highlights?: readonly string[];
  facts?: readonly InfoRow[];
  note?: string;
  /* "map": o cartão do arco desenha o mapa da ilha (IslandMini) no lugar da foto. */
  visual?: "map";
};

export type TvChapter = TvItem & {
  title: string;
  accent: string;
  items: readonly TvItem[];
};

/* O que os capítulos precisam saber do catálogo. */
export type TvCatalog = Pick<AccommodationTypesResult, "data" | "error" | "loading">;

/* O aviso de "Onde dormir" enquanto não há tipos para mostrar, um por situação do catálogo. */
const CATALOG_TEXT = {
  loading: "Carregando as acomodações…",
  error: "Não foi possível carregar as acomodações. Volte ao início e abra a seção de novo para tentar outra vez.",
  empty: "Nenhum tipo de acomodação cadastrado.",
} as const;

/* Uma hora escrita como no site: "7h", "12h30". O g faz o match devolver todas. */
const HOUR = /\b\d{1,2}h\d{0,2}\b/g;

/* As horas escritas num texto ("7h", "12h30"), para comparar uma nota com um fato. */
function hoursIn(text: string): readonly string[] {
  return text.toLowerCase().match(HOUR) ?? [];
}

/*
 * Um pedaço da nota repete um fato quando traz o valor dele inteiro, ou só
 * horas que o fato já mostra ("Almoço das 12h às 17h" e "Almoço: 12h às 17h").
 */
function repeatsFact(part: string, facts: readonly InfoRow[]): boolean {
  const lower = part.toLowerCase();
  const hours = hoursIn(part);

  return facts.some(([, value]) => {
    const factHours = hoursIn(value);
    const sameHours = hours.length > 0 && hours.every((hour) => factHours.includes(hour));
    return lower.includes(value.toLowerCase()) || sameHours;
  });
}

/*
 * Na TV a página já mostra os fatos do lugar: a linha de rodapé só fica se
 * nenhum pedaço dela repete um deles. Repetir gasta uma linha da tela e faz
 * a pessoa ler o mesmo número duas vezes.
 */
function freshNote(note: string | undefined, facts: readonly InfoRow[] = []): string | undefined {
  if (!note) return undefined;
  return note.split(" · ").some((part) => repeatsFact(part, facts)) ? undefined : note;
}

/*
 * Um lugar do hotel como item da TV, com a nota de rodapé já sem os fatos
 * repetidos. O kicker é o do próprio lugar, a menos que quem chama passe outro.
 */
function fromPlace(place: Place, kicker = place.kicker): TvItem {
  return {
    id: place.id,
    label: place.title,
    kicker,
    text: place.description,
    src: photoSrc(place.photo),
    highlights: place.highlights,
    facts: place.facts,
    note: freshNote(PLACE_NOTES[place.id as PlaceId], place.facts),
  };
}

/*
 * Um tipo de acomodação da API como item da TV: a diária no kicker, até
 * quatro comodidades como destaques e a capacidade como único fato.
 */
function fromType(type: AccommodationType): TvItem {
  return {
    id: type.code,
    label: type.name,
    kicker: `${formatPrice(type.nightlyRate)} por noite`,
    text: type.description,
    src: type.photoUrl,
    highlights: type.amenities.slice(0, 4).map(({ name }) => name),
    facts: [["Hóspedes", String(type.capacity)]],
  };
}

/*
 * Um item por tipo de acomodação. Sem tipos (carregando, erro ou vazio), um
 * item só com o aviso: a página de uma seção sempre tem o que mostrar.
 */
function catalogItems({ data, error, loading }: TvCatalog): readonly TvItem[] {
  if (data && data.length > 0) return data.map(fromType);

  const text = loading ? CATALOG_TEXT.loading : error ? CATALOG_TEXT.error : CATALOG_TEXT.empty;
  return [{ id: "catalogo", label: "Acomodações", kicker: "Onde dormir", text, src: photoSrc("suite-cliff") }];
}

/* Os itens de uma seção feita de lugares do hotel, na ordem pedida. */
const placeItems = (ids: readonly PlaceId[]): TvItem[] => ids.map((id) => fromPlace(getPlace(id)));

/*
 * Informações: um item por grupo de fatos práticos, cada um com uma foto do
 * hotel e o contato (e-mail e telefone) na nota.
 */
const stayItems: readonly TvItem[] = [
  { id: "estadia", label: "Check-in e café", kicker: "Sua estadia", photo: "suite-cliff", facts: STAY },
  { id: "chegada", label: "Como chegar", kicker: "Chegada", photo: "arrival-pavilion", facts: ARRIVAL },
  { id: "horarios", label: "Horários", kicker: "O dia no hotel", photo: "lobby", facts: HOURS },
  { id: "regras", label: "Combinados", kicker: "Políticas", photo: "main-pool", facts: POLICIES },
].map(({ photo, ...item }) => ({
  ...item,
  src: photoSrc(photo),
  note: `${CONTACT.email} · ${CONTACT.phone}`,
}));

/*
 * O kicker de um lugar da ilha: o nome da baía, ou a costa onde ele fica.
 * O cartão do TvIsland usa a mesma regra.
 */
export function coastKicker(coast: string): string {
  return coast === "baía" ? ISLAND.bay.name : `Costa ${coast}`;
}

/*
 * A ilha: a visão geral e um item por lugar, na ordem de SPOTS (do mais perto
 * ao mais longe). O TvIsland conta com isso: o item n é o SPOTS[n − 1].
 */
const islandItems: readonly TvItem[] = [
  {
    id: "ilha-geral",
    label: "Milos",
    kicker: "Visão geral",
    text: ISLAND.note,
    src: photoSrc(ISLAND.map.light),
    facts: ISLAND.facts.map(([label, value]) => [label, value] as const),
  },
  ...SPOTS.map((spot) => ({
    id: `ilha-${spot.id}`,
    label: spot.name,
    kicker: coastKicker(spot.coast),
    text: spot.summary,
    src: photoSrc(spot.photo),
    note: spot.fact,
  })),
];

/* Os sete capítulos, na ordem da landing comum. "Onde dormir" muda com o catálogo. */
export function tvChapters(catalog: TvCatalog): readonly TvChapter[] {
  const typeItems = catalogItems(catalog);

  return [
    {
      id: "abertura",
      label: "Abertura",
      kicker: PLACE_LINE,
      title: HOTEL.headline[0].trim(),
      accent: HOTEL.headline[1],
      text: "Suítes e vilas em terraços sobre uma enseada, o Spa Termal encaixado na rocha e o sol se pondo no mar.",
      src: photoSrc(HOTEL.photo),
      items: placeItems(["hotel", "aerial", "terraces", "beach-club", "cellar"]),
    },
    {
      id: "percurso",
      label: "Percurso",
      kicker: `${capitalize(numberWords(JOURNEY_PLACES.length))} lugares`,
      title: "Um lugar",
      accent: "de cada vez.",
      text: "Do pátio da chegada, no alto da falésia, ao mirante do pôr do sol: o caminho do primeiro dia.",
      src: photoSrc("arrival-pavilion"),
      items: JOURNEY_PLACES.map((place) => fromPlace(place)),
    },
    {
      id: "suites",
      label: "Onde dormir",
      kicker: "Acomodações",
      title: "De frente",
      accent: "para o mar.",
      text: "Cada tipo de acomodação, com a diária, quantos hóspedes cabem e o que ele tem.",
      src: photoSrc("suite-cliff"),
      items: typeItems,
    },
    {
      id: "dia",
      label: "Sol a sol",
      kicker: `Das ${formatHour(DAY_START)} às ${formatHour(DAY_END)}`,
      title: "Um dia",
      accent: "no hotel.",
      text: "Café debaixo da pérgola, a água morna dentro da rocha, o sol entrando no mar e o jantar à luz de velas.",
      src: photoSrc("all-day-terrace"),
      items: DAY_MOMENTS.map((moment) => {
        const place = getPlace(moment.placeId);
        return {
          id: `dia-${moment.hour}`,
          label: moment.title,
          kicker: `${formatHour(moment.hour)} · ${moment.where}`,
          text: moment.text,
          src: photoSrc(moment.photo),
          highlights: place.highlights.slice(0, 3),
          facts: place.facts,
          note: freshNote(PLACE_NOTES[moment.placeId], place.facts),
        };
      }),
    },
    {
      id: "ilha",
      label: "A ilha",
      kicker: `${capitalize(numberWords(SPOTS.length))} lugares indicados`,
      title: ISLAND.title[0].trim(),
      accent: ISLAND.title[1],
      text: "O mapa de relevo de Milos, com o caminho do hotel até cada praia, vila e ruína que os anfitriões indicam.",
      src: photoSrc(ISLAND.map.light),
      visual: "map",
      items: islandItems,
    },
    {
      id: "galeria",
      label: "Galeria",
      kicker: `${capitalize(numberWords(PHOTOS.length, true))} fotos`,
      title: "Um hotel",
      accent: "inteiro.",
      text: "Da falésia à areia, foto por foto: o que cada lugar é, onde fica e quando abre.",
      src: photoSrc("main-pool"),
      items: PHOTOS.map((photo) => {
        const { facts } = getPlace(photo.placeId);
        return {
          id: `foto-${photo.file}`,
          label: photo.title,
          kicker: photo.kicker,
          text: photo.caption,
          src: photoSrc(photo.file),
          facts,
          note: freshNote(PLACE_NOTES[photo.placeId], facts),
        };
      }),
    },
    /* Só informação prática: o rodapé fica escondido na TV. Reservar é o botão do canto de cima. */
    {
      id: "info",
      label: "Informações",
      kicker: "Fim do percurso",
      title: "Antes",
      accent: "de vir.",
      text: "Check-in e check-out, como chegar a Milos, os horários do hotel e os combinados.",
      src: photoSrc("arrival-pavilion"),
      items: stayItems,
    },
  ];
}
