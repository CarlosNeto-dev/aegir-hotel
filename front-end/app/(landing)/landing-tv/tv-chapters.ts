import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { DAY_MOMENTS, formatHour } from "@/app/_shared/lib/data/day-moments";
import {
  ARRIVAL,
  CONTACT,
  HOURS,
  PLACE_NOTES,
  POLICIES,
  STAY,
  type InfoRow,
} from "@/app/_shared/lib/data/hotel-info";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import {
  formatPrice,
  getPlace,
  JOURNEY_PLACES,
  photoSrc,
  type Place,
  type PlaceId,
} from "@/app/_shared/lib/data/places";

/*
 * O conteúdo da landing na TV, em dois níveis:
 * 1. as seis seções, num coverflow curvo;
 * 2. a página de uma seção: cada "fragmento" (lugar, tipo de acomodação,
 *    hora do dia, foto) com as mesmas informações da seção comum —
 *    descrição, destaques, números e a linha prática.
 * Tudo vem dos mesmos dados das seções normais; os tipos de acomodação vêm
 * do catálogo da API.
 */
export type TvItem = {
  id: string;
  label: string;
  kicker: string;
  text: string;
  /* O endereço pronto da foto: de public/photos (photoSrc) ou o foto_url da API. */
  src: string;
  highlights?: readonly string[];
  facts?: readonly InfoRow[];
  note?: string;
};

export type TvChapter = TvItem & {
  title: string;
  accent: string;
  items: readonly TvItem[];
};

/* O que os capítulos precisam saber do catálogo. */
export type TvCatalog = Pick<AccommodationTypesResult, "data" | "error" | "loading">;

const CATALOG_TEXT = {
  loading: "Carregando as acomodações…",
  error: "Não foi possível carregar as acomodações. Volte ao início e abra a seção de novo para tentar outra vez.",
  empty: "Nenhum tipo de acomodação cadastrado.",
} as const;

function fromPlace(place: Place, kicker = place.kicker): TvItem {
  return {
    id: place.id,
    label: place.title,
    kicker,
    text: place.description,
    src: photoSrc(place.photo),
    highlights: place.highlights,
    facts: place.facts,
    note: PLACE_NOTES[place.id as PlaceId],
  };
}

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
  return [{ id: "catalogo", label: "Acomodações", kicker: "Onde dormir", text, src: photoSrc("suite-dune") }];
}

const placeItems = (ids: readonly PlaceId[]) => ids.map((id) => fromPlace(getPlace(id)));

const stayItems: readonly TvItem[] = [
  { id: "estadia", label: "Check-in e café", kicker: "Sua estadia", photo: "suite-terrace", facts: STAY },
  { id: "chegada", label: "Como chegar", kicker: "Chegada", photo: "street-entrance", facts: ARRIVAL },
  { id: "horarios", label: "Horários", kicker: "O dia no hotel", photo: "lobby", facts: HOURS },
  { id: "regras", label: "Combinados", kicker: "Políticas", photo: "pool-courtyard", facts: POLICIES },
].map(({ photo, ...item }) => ({
  ...item,
  src: photoSrc(photo),
  text: "Para reservar, abra o Aegir no celular ou no computador, no mesmo endereço, ou fale com a recepção.",
  note: `${CONTACT.email} · ${CONTACT.phone}`,
}));

/* Os seis capítulos. "Onde dormir" e "Sua estadia" mudam com o catálogo. */
export function tvChapters(catalog: TvCatalog): readonly TvChapter[] {
  const typeItems = catalogItems(catalog);

  return [
    {
      id: "abertura",
      label: "Abertura",
      kicker: "Hotel · litoral norte da Bahia",
      title: "Um U aberto",
      accent: "para o mar.",
      text: "A 50 minutos do aeroporto de Salvador: suítes de frente para o mar, o Restaurante Sal pé na areia e o Spa Água.",
      src: photoSrc("aerial-sunset"),
      items: placeItems(["hotel", "entrance", "facade", "wing", "plan"]),
    },
    {
      id: "percurso",
      label: "Percurso",
      kicker: "Seis lugares",
      title: "Um lugar",
      accent: "de cada vez.",
      text: "Do lobby ao mirante, o caminho que um hóspede faz no primeiro dia.",
      src: photoSrc("pool-courtyard"),
      items: JOURNEY_PLACES.map((place) => fromPlace(place)),
    },
    {
      id: "suites",
      label: "Onde dormir",
      kicker: "Acomodações",
      title: "De frente",
      accent: "para o mar.",
      text: "Cada tipo de acomodação, com a diária, quantos hóspedes cabem e o que ele tem.",
      src: photoSrc("suite-dune"),
      items: typeItems,
    },
    {
      id: "dia",
      label: "Sol a sol",
      kicker: "Das 8h às 20h",
      title: "Um dia",
      accent: "no hotel.",
      text: "Café debaixo da palhinha, mergulho na borda infinita, massagem e o jantar pé na areia.",
      src: photoSrc("beach-restaurant"),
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
          note: PLACE_NOTES[moment.placeId],
        };
      }),
    },
    {
      id: "galeria",
      label: "Galeria",
      kicker: "Dezesseis fotos",
      title: "Um hotel",
      accent: "inteiro.",
      text: "Do pátio às suítes: o que cada lugar é, onde fica e quando abre.",
      src: photoSrc("white-model"),
      items: PHOTOS.map((photo) => ({
        id: `foto-${photo.file}`,
        label: photo.title,
        kicker: photo.kicker,
        text: photo.caption,
        src: photoSrc(photo.file),
        facts: getPlace(photo.placeId).facts,
        note: PLACE_NOTES[photo.placeId],
      })),
    },
    {
      id: "reserva",
      label: "Sua estadia",
      kicker: "Fim do percurso",
      title: "Sua estadia",
      accent: "começa aqui.",
      text: "Check-in, como chegar, horários e combinados. A reserva se faz pelo celular ou pelo computador.",
      src: photoSrc("suite-terrace"),
      items: [...stayItems, ...(catalog.data?.length ? typeItems : [])],
    },
  ];
}
