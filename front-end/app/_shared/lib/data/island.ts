import { AIRPORT_DRIVE_MIN, PORT_DRIVE_MIN } from "./hotel-info";
import { numberWords } from "./number-words";

/*
 * Os dados da seção "A ilha": os lugares de Milos que os anfitriões indicam,
 * com o caminho a partir do hotel, e o que o mapa precisa para ser desenhado.
 * Só dados; as contas do mapa ficam em funções puras na própria seção.
 *
 * De onde vêm os números (calculados em 2026-12-03, com o hotel no
 * promontório a leste da enseada de Kipos, 36,6612 / 24,4347):
 * - de carro: o caminho de menor tempo pelas vias do OpenStreetMap, a
 *   40 km/h no asfalto e 20 km/h na terra, já com o acesso do hotel até a
 *   estrada Kipos–Provatas (~0,9 km);
 * - de barco: do píer da enseada (36,6610 / 24,4310), a pelo menos 150 m da
 *   costa, a 15 nós (~28 km/h), no barco elétrico do hotel.
 * Minutos arredondados de 5 em 5, km ao inteiro.
 */

/* Um ponto do mapa, na ordem do OpenStreetMap: latitude e longitude. */
export type LatLon = readonly [lat: number, lon: number];

/* Os tipos de lugar, que são também as abas da lista (ALL_SPOT_TYPES). */
export type SpotType = "praias" | "vilas" | "historia" | "barco";

/* Como se chega ao lugar a partir do hotel. */
export type TravelMode = "carro" | "barco";

/* Um lugar da ilha que os anfitriões indicam. */
export type Spot = {
  id: string;
  name: string;
  /* A foto (public/photos) e o que ela mostra, para o texto alternativo. */
  photo: string;
  photoAlt: string;
  type: SpotType;
  lat: number;
  lon: number;
  coast: string;
  summary: string;
  /* "Bom saber": um aviso prático. */
  fact: string;
  mode: TravelMode;
  minutes: number;
  /* O caminho a partir do hotel, numa frase. */
  from: string;
};

/* Um trajeto: a distância, o tempo e, se houver, até onde o carro vai. */
type Trip = { km: number; minutes: number; to?: string };

/* O tipo de um nome do mapa: ilha, pico ou vila. */
export type IslandPlaceKind = "island" | "peak" | "village";

/* Um nome do mapa (OpenStreetMap). rank 1 aparece sempre; 2 com a câmera mais perto; 3 só bem perto. */
export type IslandPlace = { name: string; kind: IslandPlaceKind; lat: number; lon: number; rank: 1 | 2 | 3; ele?: number };

/* Um ponto marcado no mapa, com o nome e, se houver, uma nota. */
export type Landmark = { name: string; lat: number; lon: number; note?: string };

/* A duração escrita para o texto: "20 min" até uma hora; depois, "1 h 05". */
export function tripTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}

/* "De carro, 14 km, cerca de 20 min, até …; depois, …." e uma frase a mais, se houver. */
function byCar(trip: Trip, tail = "", more = ""): Pick<Spot, "mode" | "minutes" | "from"> {
  const to = trip.to ? `, até ${trip.to}` : "";
  const then = tail ? `; ${tail}` : "";
  return {
    mode: "carro",
    minutes: trip.minutes,
    from: `De carro, ${trip.km} km, cerca de ${tripTime(trip.minutes)}${to}${then}.${more ? ` ${more}` : ""}`,
  };
}

/* As praias do sul também se alcançam no barco do hotel, a partir do píer. */
const SOUTH_BOAT: Trip = { km: 4, minutes: 10 };
const BY_BOAT_SOUTH = `Ou no barco do hotel, ${SOUTH_BOAT.km} km pela costa sul, cerca de ${tripTime(SOUTH_BOAT.minutes)}.`;

/* Do mais perto ao mais longe do hotel. */
export const SPOTS: readonly Spot[] = [
  {
    id: "firiplaka",
    name: "Firiplaka",
    photo: "spot-firiplaka",
    photoAlt:
      "A praia de Firiplaka, com areia clara e água rasa e turquesa sob falésias em camadas de branco, ocre, vermelho e cinza.",
    type: "praias",
    lat: 36.668,
    lon: 24.462,
    coast: "sul",
    summary: "Uma faixa longa de areia, com fundo que desce devagar, debaixo de falésias em camadas de várias cores.",
    fact: "O estacionamento fica no alto da falésia, e o acesso passa por uma zona de mineração.",
    ...byCar({ km: 5, minutes: 10 }, "", BY_BOAT_SOUTH),
  },
  {
    id: "tsigrado",
    name: "Tsigrado",
    photo: "spot-tsigrado",
    photoAlt:
      "A enseada de Tsigrado vista do alto, entre paredões de rocha clara, com a escada na fenda que desce até a areia e a água transparente.",
    type: "praias",
    lat: 36.662,
    lon: 24.469,
    coast: "sul",
    summary: "Uma enseada pequena entre paredões; a descida é por uma fenda na rocha.",
    fact: "Por terra, a descida é com corda e escada de madeira, e não serve para crianças pequenas. De barco é o jeito fácil.",
    ...byCar({ km: 6, minutes: 10 }, "depois, a descida pela fenda", BY_BOAT_SOUTH),
  },
  {
    id: "kleftiko",
    name: "Kleftiko",
    photo: "spot-kleftiko",
    photoAlt:
      "Kleftiko visto do mar, com arcos e pilares de rocha vulcânica branca, grutas na linha d'água e um veleiro ancorado ao fundo.",
    type: "barco",
    lat: 36.652,
    lon: 24.333,
    coast: "sudoeste",
    summary:
      "Falésias e arcos de rocha vulcânica branca, com grutas marinhas onde dá para nadar e fazer snorkel em água turquesa.",
    fact: "Não há estrada até lá: só se chega pelo mar.",
    mode: "barco",
    minutes: 20,
    from: "No barco elétrico do hotel, a partir do píer: 9 km pela costa sul, cerca de 20 min.",
  },
  {
    id: "paliochori",
    name: "Paliochori",
    photo: "spot-paliochori",
    photoAlt:
      "A praia de Paliochori, de areia escura, sob falésias amarelas, vermelhas e ocres, com um fio de vapor saindo das pedras da beira.",
    type: "praias",
    lat: 36.676,
    lon: 24.517,
    coast: "sul",
    summary:
      "Uma praia grande, de falésias coloridas, com fontes termais submarinas: há trechos de água morna, bolhas e areia quente.",
    fact: "Tem uma parte organizada, com tavernas e bares, e uma parte livre. Uma das tavernas cozinha na areia quente.",
    ...byCar({ km: 14, minutes: 20 }),
  },
  {
    id: "sarakiniko",
    name: "Sarakiniko",
    photo: "spot-sarakiniko",
    photoAlt:
      "As rochas brancas e lisas de Sarakiniko, esculpidas pelo vento, ao lado da enseada estreita de água azul-escura.",
    type: "praias",
    lat: 36.743,
    lon: 24.458,
    coast: "norte",
    summary:
      "Rocha vulcânica branca esculpida pelo vento e pelo mar, como uma paisagem lunar, com uma enseada estreita para nadar.",
    fact: "No alto verão o estacionamento enche cedo: vale ir ao nascer do sol ou no fim da tarde.",
    ...byCar({ km: 13, minutes: 20 }, "depois, uns 200 m a pé"),
  },
  {
    id: "mandrakia",
    name: "Mandrakia",
    photo: "spot-mandrakia",
    photoAlt:
      "O pequeno porto de Mandrakia, com casas de pescador de portas coloridas, barquinhos de madeira e uma mesa de taverna à beira d'água.",
    type: "vilas",
    lat: 36.75,
    lon: 24.446,
    coast: "norte",
    summary: "Um porto minúsculo, cercado de syrmata e de barcos, com uma taverna.",
    fact: "A estrada é asfaltada até o porto.",
    ...byCar({ km: 14, minutes: 20 }),
  },
  {
    id: "catacumbas",
    name: "Catacumbas de Milos",
    photo: "spot-catacombs",
    photoAlt:
      "Uma galeria das Catacumbas de Milos, escavada na rocha clara, com nichos funerários em arco iluminados por luz baixa e quente.",
    type: "historia",
    lat: 36.737,
    lon: 24.424,
    coast: "norte",
    summary: "Um cemitério cristão subterrâneo, dos séculos I a V, com galerias escavadas na rocha.",
    fact: "Ficam perto de Tripiti, a uns 200 m do teatro antigo, e têm estacionamento próprio.",
    ...byCar({ km: 14, minutes: 20 }),
  },
  {
    id: "venus",
    name: "Onde a Vênus de Milo foi achada",
    photo: "spot-venus-site",
    photoAlt:
      "Encosta com oliveiras antigas, restos baixos de muros de pedra seca e blocos de mármore gastos no capim seco, com a baía de Milos e as montanhas ao fundo.",
    type: "historia",
    lat: 36.738,
    lon: 24.423,
    coast: "norte",
    summary:
      "Uma placa marca o ponto onde a estátua foi encontrada por um agricultor, em 8 de abril de 1820. Ela está no Louvre desde 1821.",
    fact: "Fica no caminho do teatro antigo, uns 100 m antes dele. A estátua é do século II a.C.",
    ...byCar(
      { km: 14, minutes: 20, to: "o estacionamento das catacumbas" },
      "depois, uns 100 m a pé pelo caminho do teatro",
    ),
  },
  {
    id: "teatro",
    name: "Teatro antigo de Milos",
    photo: "spot-ancient-theatre",
    photoAlt:
      "O teatro antigo de Milos, com fileiras de mármore branco em semicírculo na encosta, voltadas para a baía azul lá embaixo.",
    type: "historia",
    lat: 36.738,
    lon: 24.421,
    coast: "norte",
    summary: "Um teatro de mármore de época romana, erguido sobre um helenístico, com a arquibancada voltada para a baía.",
    fact: "Hoje comporta cerca de 700 pessoas e ainda recebe espetáculos.",
    ...byCar(
      { km: 14, minutes: 20, to: "o estacionamento das catacumbas" },
      "depois, uns 200 m a pé por um caminho sinalizado",
    ),
  },
  {
    id: "plaka",
    name: "Plaka e o Kastro",
    photo: "spot-plaka-kastro",
    photoAlt:
      "As casas brancas cúbicas de Plaka, o morro do Kastro com ruínas de pedra e uma capela branca no alto, e a baía de Milos com as ilhas ao fundo.",
    type: "vilas",
    lat: 36.746,
    lon: 24.422,
    coast: "norte",
    summary:
      "A capital fica no alto do platô. Dá para subir a pé até as ruínas do Kastro veneziano, do século XIII, passando pela igreja Panagia Thalassitra, com vista da baía e do mar aberto.",
    fact: "A subida é curta, com degraus e trechos irregulares, e o acesso é livre. O pôr do sol é a hora clássica.",
    ...byCar({ km: 15, minutes: 20 }, "", "Dentro de Plaka, tudo é a pé."),
  },
  {
    id: "klima",
    name: "Klima",
    photo: "spot-klima",
    photoAlt:
      "As casas de pescador de Klima, com portas e varandas de cores vivas coladas na água calma e barquinhos na frente.",
    type: "vilas",
    lat: 36.735,
    lon: 24.42,
    coast: "baía",
    summary:
      "Uma fileira de syrmata, as casas de pescador de dois andares: embaixo, portas coloridas para guardar o barco; em cima, a moradia.",
    fact: "A descida a partir de Tripiti é estreita. A vila olha para a boca da baía e fica mais bonita no fim da tarde.",
    ...byCar({ km: 15, minutes: 25 }),
  },
  {
    id: "pollonia",
    name: "Pollonia",
    photo: "spot-pollonia",
    photoAlt:
      "A vila de Pollonia, com a prainha sob tamargueiras, tavernas na beira d'água, barcos de pesca e a ilha de Kimolos ao fundo.",
    type: "vilas",
    lat: 36.763,
    lon: 24.526,
    coast: "nordeste",
    summary:
      "Uma vila de pescadores na ponta nordeste, com praia e tavernas à beira d’água, de frente para a ilha de Kimolos.",
    fact: "Daqui sai o ferry local para Psathi, em Kimolos, numa travessia de cerca de meia hora.",
    ...byCar({ km: 18, minutes: 25 }),
  },
  {
    id: "thiorichia",
    name: "Thiorichia, as minas de enxofre",
    photo: "spot-thiorichia",
    photoAlt:
      "As ruínas da mina de enxofre de Thiorichia, com galpões de pedra, vagões enferrujados sobre trilhos e rochas amareladas junto à praia.",
    type: "historia",
    lat: 36.694,
    lon: 24.543,
    coast: "leste",
    summary:
      "As ruínas de uma mina de enxofre junto a uma praia: vagões nos trilhos, ferramentas enferrujadas e galpões.",
    fact: "O acesso é por uma estrada de terra a partir de Zefyria; os últimos 500 m são a pé.",
    ...byCar({ km: 17, minutes: 30 }, "os últimos 2 km são de terra e, depois, uns 500 m a pé"),
  },
  {
    id: "sykia",
    name: "Gruta de Sykia",
    photo: "spot-sykia",
    photoAlt:
      "Dentro da Gruta de Sykia, a luz entra pelo teto desabado e ilumina a água turquesa, a prainha de seixos e o túnel aberto para o mar.",
    type: "barco",
    lat: 36.668,
    lon: 24.321,
    coast: "oeste",
    summary:
      "Uma gruta marinha cujo teto desabou: você entra por um túnel no mar e encontra uma prainha de seixos a céu aberto.",
    fact: "Só barcos pequenos entram, e só com o mar calmo. A água é funda e fria.",
    mode: "barco",
    minutes: 30,
    from: "No barco do hotel, a partir do píer: 13 km pela costa sul, dobrando o cabo sudoeste, cerca de 30 min.",
  },
];

/* Todas as abas possíveis, cada uma com a sua dica. */
const ALL_SPOT_TYPES = [
  { id: "todos", label: "Todos", hint: "O que os anfitriões mais indicam, do mais perto ao mais longe do hotel." },
  { id: "praias", label: "Praias", hint: "Areia, rocha branca e água morna: as praias que valem a travessia da ilha." },
  { id: "vilas", label: "Vilas", hint: "A capital no alto do platô e os portos de pescadores, com as suas casas de barco." },
  {
    id: "historia",
    label: "História",
    hint: "Um teatro, as catacumbas e o lugar de uma estátua famosa, quase lado a lado, e uma mina à beira-mar.",
  },
  { id: "barco", label: "De barco", hint: "O que só se alcança pelo mar, a partir do píer da enseada." },
] as const;

/* As abas: "Todos" e só os tipos que têm algum lugar. */
export const SPOT_TYPES = ALL_SPOT_TYPES.filter(
  (type) => type.id === "todos" || SPOTS.some((spot) => spot.type === type.id),
);

/* Os textos e as medidas da seção, o mapa de relevo e os pontos fixos (hotel, porto, aeroporto). */
export const ISLAND = {
  kicker: "A ilha",
  title: ["Milos, ", "além da enseada."],
  note: "Milos é uma ilha vulcânica em forma de ferradura, a mais a sudoeste das Cíclades. O hotel fica na costa sudoeste, perto de Kipos; as praias do sul ficam a poucos minutos, e as vilas e o porto, ao norte, em volta da baía.",
  lead: `Estes são os ${numberWords(SPOTS.length)} lugares que os anfitriões mais indicam, com o caminho a partir do hotel. Escolha um no mapa ou na lista.`,
  facts: [
    ["Arquipélago", "Cíclades, Grécia"],
    ["Área", "cerca de 151 km²"],
    ["Forma", "uma ferradura em volta da baía"],
    ["Porto", "Adamas"],
  ],
  /* A caixa da ilha, para enquadrar a câmera. */
  bounds: { latMin: 36.6459, latMax: 36.7737, lonMin: 24.3184, lonMax: 24.5475 },
  /* Multiplique a diferença de longitude por isto antes de desenhar (cos 36,7°). */
  lonScale: 0.8,
  /*
   * O mapa de relevo, desenhado uma vez em Web Mercator: a imagem cobre
   * lonMin → lonMax na largura e começa em latMax no alto. "deep" é a cor do
   * mar aberto nas bordas, em cada tema.
   */
  map: {
    projection: "web-mercator",
    lonMin: 24.28,
    lonMax: 24.625,
    latMax: 36.8,
    latMin: 36.614995,
    width: 3600,
    height: 2408,
    metersPerPixel: 8.553,
    light: "map-milos-light",
    dark: "map-milos-dark",
    deep: { light: "#d0d9e0", dark: "#0e1115" },
  },
  hotel: { name: "Aegir", lat: 36.6612, lon: 24.4347, note: "Costa sudoeste, voltada para o oeste" },
  port: {
    name: "Porto de Adamas",
    lat: 36.726,
    lon: 24.447,
    note: `Onde chegam os ferries · ${PORT_DRIVE_MIN} min de carro até o hotel`,
  },
  airport: { name: "Aeroporto de Milos", lat: 36.697, lon: 24.476, note: `${AIRPORT_DRIVE_MIN} min de carro até o hotel` },
  bay: { name: "Baía de Milos", lat: 36.722, lon: 24.412 },
  modes: { barco: "De barco", carro: "De carro" },
  travelNote: [
    "Os tempos são aproximados, arredondados de 5 em 5 minutos, e contam a partir do hotel.",
    "De carro, pelo caminho mais rápido nas estradas da ilha, a uns 40 km/h no asfalto e 20 km/h na terra, já com o acesso do hotel até a estrada; de barco, do píer da enseada, pela costa, a 15 nós.",
    AIRPORT_DRIVE_MIN === PORT_DRIVE_MIN
      ? `O aeroporto e o porto de Adamas ficam a uns ${tripTime(AIRPORT_DRIVE_MIN)} de carro.`
      : `O aeroporto fica a uns ${tripTime(AIRPORT_DRIVE_MIN)} de carro, e o porto de Adamas a ${tripTime(PORT_DRIVE_MIN)}.`,
    "O hotel leva e busca, de carro com motorista ou de barco.",
  ].join(" "),
  cta: "Peça ao seu anfitrião um carro, o barco do hotel ou um roteiro de um dia.",
  /*
   * Curto e num canto, como pede o guia de atribuição do OpenStreetMap
   * (legível, perto do mapa, com caminho para a licença: o link do crédito).
   */
  attribution: "© OpenStreetMap · Relevo: AWS Terrain Tiles",
  attributionHref: "https://www.openstreetmap.org/copyright",
} as const;

/* Nomes escritos por cima do mapa. Os que já são lugares da lista (Plaka, Klima…) não se repetem. */
export const ISLAND_PLACES: readonly IslandPlace[] = [
  { name: "Kimolos", kind: "island", lat: 36.789, lon: 24.566, rank: 1 },
  { name: "Profitis Ilias", kind: "peak", ele: 748, lat: 36.6763, lon: 24.3826, rank: 1 },
  { name: "Zefyria", kind: "village", lat: 36.7006, lon: 24.4906, rank: 2 },
  { name: "Provatas", kind: "village", lat: 36.6707, lon: 24.4465, rank: 2 },
  { name: "Empourios", kind: "village", lat: 36.71, lon: 24.3918, rank: 2 },
  { name: "Triovasalos", kind: "village", lat: 36.7445, lon: 24.4327, rank: 3 },
  { name: "Firopotamos", kind: "village", lat: 36.7579, lon: 24.4282, rank: 3 },
  { name: "Pachaina", kind: "village", lat: 36.7528, lon: 24.4989, rank: 3 },
  { name: "Achivadolimni", kind: "village", lat: 36.6889, lon: 24.45, rank: 3 },
  { name: "Agia Kyriaki", kind: "village", lat: 36.6717, lon: 24.4976, rank: 3 },
  { name: "Kipos", kind: "village", lat: 36.6655, lon: 24.4322, rank: 3 },
  { name: "Psathi", kind: "village", lat: 36.7864, lon: 24.5788, rank: 3 },
  { name: "Chondro Vouno", kind: "peak", ele: 636, lat: 36.6822, lon: 24.3713, rank: 3 },
];

/*
 * Os caminhos de carro pelas estradas reais (OpenStreetMap), do hotel a cada
 * lugar "carro", em [lat, lon] simplificados (~30 m). O primeiro trecho é o
 * acesso do hotel até a estrada. Vênus e teatro: até o estacionamento das
 * catacumbas e, depois, a pé.
 */
export const ROADS: Readonly<Record<string, readonly LatLon[]>> = {
  "firiplaka": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4428], [36.6749, 24.4477], [36.6785, 24.4504], [36.6761, 24.451], [36.6753, 24.452], [36.674, 24.4524], [36.6737, 24.4538], [36.6728, 24.4549], [36.6728, 24.4572], [36.6719, 24.4583], [36.6699, 24.459], [36.6701, 24.4604], [36.6705, 24.4609], [36.668, 24.462]],
  "tsigrado": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4428], [36.6749, 24.4477], [36.6785, 24.4504], [36.6761, 24.451], [36.6753, 24.452], [36.6741, 24.4523], [36.6737, 24.4538], [36.6728, 24.4549], [36.6731, 24.4627], [36.6739, 24.4648], [36.6735, 24.4665], [36.672, 24.4684], [36.6708, 24.4688], [36.6682, 24.4674], [36.6665, 24.4687], [36.6645, 24.4684], [36.6639, 24.4689], [36.6632, 24.4685], [36.662, 24.469]],
  "paliochori": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.6855, 24.4489], [36.6868, 24.4492], [36.689, 24.4509], [36.6891, 24.4528], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4589], [36.6943, 24.4606], [36.6997, 24.4675], [36.704, 24.4707], [36.7074, 24.4701], [36.7041, 24.4789], [36.7014, 24.4847], [36.7006, 24.4904], [36.696, 24.4903], [36.693, 24.4929], [36.6929, 24.4938], [36.6886, 24.4957], [36.6879, 24.4972], [36.688, 24.4999], [36.6869, 24.5005], [36.685, 24.5043], [36.6843, 24.505], [36.6838, 24.5077], [36.6828, 24.5078], [36.681, 24.5099], [36.6802, 24.51], [36.6806, 24.5113], [36.6798, 24.5123], [36.6789, 24.5122], [36.6777, 24.5133], [36.6765, 24.5133], [36.6759, 24.5155], [36.6767, 24.5166], [36.676, 24.517]],
  "sarakiniko": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.704, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7169, 24.4628], [36.7234, 24.4571], [36.7244, 24.4575], [36.7274, 24.4563], [36.7294, 24.4562], [36.7305, 24.4551], [36.7333, 24.4538], [36.7339, 24.4528], [36.7349, 24.4525], [36.7353, 24.4499], [36.7359, 24.4493], [36.736, 24.4535], [36.7351, 24.4549], [36.7356, 24.4565], [36.7356, 24.4557], [36.7361, 24.4556], [36.7389, 24.4584], [36.7425, 24.459], [36.7435, 24.4599], [36.743, 24.458]],
  "mandrakia": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.7041, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7169, 24.4628], [36.7234, 24.4571], [36.7244, 24.4575], [36.7274, 24.4563], [36.7294, 24.4562], [36.7305, 24.4551], [36.7333, 24.4538], [36.7339, 24.4528], [36.7349, 24.4525], [36.7353, 24.4498], [36.7361, 24.4493], [36.7364, 24.4479], [36.7374, 24.4469], [36.7379, 24.443], [36.7405, 24.4422], [36.7428, 24.4406], [36.7432, 24.4391], [36.7437, 24.4396], [36.7444, 24.4426], [36.7461, 24.4433], [36.748, 24.445], [36.75, 24.446]],
  "catacumbas": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.7044, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7166, 24.463], [36.7231, 24.4574], [36.7241, 24.4559], [36.7253, 24.4552], [36.7275, 24.452], [36.7272, 24.4519], [36.7273, 24.4468], [36.7321, 24.4446], [36.7324, 24.4433], [36.7325, 24.444], [36.7326, 24.4434], [36.7342, 24.4422], [36.7346, 24.441], [36.7372, 24.4376], [36.7394, 24.4362], [36.7394, 24.4346], [36.7405, 24.4333], [36.7397, 24.4316], [36.7382, 24.4318], [36.737, 24.4309], [36.7362, 24.4316], [36.7354, 24.4315], [36.7351, 24.4308], [36.735, 24.4298], [36.7359, 24.428], [36.736, 24.4241], [36.737, 24.424]],
  "venus": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.7044, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7166, 24.463], [36.7231, 24.4574], [36.7241, 24.4559], [36.7253, 24.4552], [36.7275, 24.452], [36.7272, 24.4519], [36.7273, 24.4468], [36.7321, 24.4446], [36.7324, 24.4433], [36.7325, 24.444], [36.7326, 24.4434], [36.7342, 24.4422], [36.7346, 24.441], [36.7372, 24.4376], [36.7394, 24.4362], [36.7394, 24.4346], [36.7405, 24.4333], [36.7397, 24.4316], [36.7382, 24.4318], [36.737, 24.4309], [36.7362, 24.4316], [36.7354, 24.4315], [36.7351, 24.4308], [36.735, 24.4298], [36.7359, 24.428], [36.736, 24.4241], [36.737, 24.424], [36.738, 24.423]],
  "teatro": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.7044, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7166, 24.463], [36.7231, 24.4574], [36.7241, 24.4559], [36.7253, 24.4552], [36.7275, 24.452], [36.7272, 24.4519], [36.7273, 24.4468], [36.7321, 24.4446], [36.7324, 24.4433], [36.7325, 24.444], [36.7326, 24.4434], [36.7342, 24.4422], [36.7346, 24.441], [36.7372, 24.4376], [36.7394, 24.4362], [36.7394, 24.4346], [36.7405, 24.4333], [36.7397, 24.4316], [36.7382, 24.4318], [36.737, 24.4309], [36.7362, 24.4316], [36.7354, 24.4315], [36.7351, 24.4308], [36.735, 24.4298], [36.7359, 24.428], [36.736, 24.4241], [36.737, 24.424], [36.738, 24.421]],
  "plaka": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.689, 24.4527], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6994, 24.4673], [36.7044, 24.4707], [36.7073, 24.4701], [36.709, 24.469], [36.7128, 24.465], [36.7169, 24.4628], [36.7234, 24.4571], [36.7244, 24.4575], [36.7274, 24.4563], [36.7294, 24.4562], [36.7348, 24.4525], [36.7353, 24.4498], [36.7361, 24.4493], [36.7364, 24.4479], [36.7374, 24.4468], [36.7379, 24.443], [36.7409, 24.4419], [36.744, 24.4343], [36.7443, 24.4319], [36.7452, 24.4313], [36.7452, 24.4302], [36.7467, 24.4309], [36.7468, 24.4296], [36.7477, 24.4283], [36.747, 24.4268], [36.7485, 24.4244], [36.7485, 24.4231], [36.7477, 24.4226], [36.7474, 24.4219], [36.746, 24.422]],
  "klima": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.6855, 24.4489], [36.6868, 24.4492], [36.689, 24.4509], [36.6891, 24.4528], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4587], [36.6943, 24.4605], [36.6996, 24.4674], [36.7039, 24.4706], [36.7068, 24.4702], [36.709, 24.469], [36.7128, 24.465], [36.7181, 24.4617], [36.7253, 24.4552], [36.7275, 24.452], [36.7272, 24.4519], [36.7273, 24.4468], [36.7321, 24.4446], [36.7324, 24.4433], [36.7325, 24.444], [36.7326, 24.4434], [36.7342, 24.4422], [36.7346, 24.441], [36.7372, 24.4376], [36.7395, 24.4361], [36.7394, 24.4346], [36.7405, 24.4333], [36.7397, 24.4316], [36.7382, 24.4318], [36.737, 24.4309], [36.7362, 24.4316], [36.7354, 24.4315], [36.7351, 24.4308], [36.735, 24.4298], [36.7359, 24.428], [36.736, 24.4257], [36.736, 24.4239], [36.7354, 24.4214], [36.7363, 24.4229], [36.7365, 24.4225], [36.7358, 24.4193], [36.735, 24.42]],
  "pollonia": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.686, 24.4489], [36.6888, 24.4508], [36.6891, 24.4528], [36.6911, 24.4535], [36.6916, 24.4541], [36.6918, 24.4559], [36.6935, 24.4571], [36.6936, 24.4589], [36.6943, 24.4606], [36.6996, 24.4674], [36.7039, 24.4706], [36.7074, 24.4701], [36.7107, 24.4675], [36.7128, 24.465], [36.7166, 24.463], [36.7192, 24.4605], [36.7204, 24.4628], [36.7221, 24.4614], [36.7234, 24.461], [36.7239, 24.4643], [36.7279, 24.4659], [36.729, 24.4671], [36.7294, 24.4686], [36.7313, 24.4693], [36.732, 24.4703], [36.7334, 24.4706], [36.7336, 24.4738], [36.7352, 24.4757], [36.7374, 24.4764], [36.737, 24.4784], [36.738, 24.48], [36.7409, 24.483], [36.7415, 24.4865], [36.7423, 24.4875], [36.7428, 24.489], [36.7464, 24.4933], [36.748, 24.4961], [36.7515, 24.4985], [36.7525, 24.5005], [36.7523, 24.502], [36.7538, 24.5038], [36.7547, 24.5068], [36.7574, 24.5102], [36.756, 24.5124], [36.7562, 24.5148], [36.7583, 24.5196], [36.7595, 24.5206], [36.7618, 24.5252], [36.763, 24.526]],
  "thiorichia": [[36.6612, 24.4347], [36.6672, 24.4342], [36.6681, 24.4351], [36.6678, 24.4362], [36.6687, 24.4371], [36.6702, 24.4412], [36.6727, 24.4427], [36.6749, 24.4477], [36.6784, 24.4504], [36.6817, 24.4496], [36.6838, 24.4499], [36.6855, 24.4489], [36.6868, 24.4492], [36.689, 24.4509], [36.6891, 24.4528], [36.6915, 24.4539], [36.6918, 24.4559], [36.6935, 24.4572], [36.6936, 24.4589], [36.6943, 24.4606], [36.6997, 24.4675], [36.704, 24.4707], [36.7074, 24.4701], [36.7041, 24.4789], [36.7014, 24.4847], [36.7006, 24.4903], [36.696, 24.4903], [36.693, 24.4929], [36.6929, 24.4938], [36.6886, 24.4957], [36.6879, 24.4972], [36.6879, 24.4999], [36.6869, 24.5004], [36.6862, 24.5015], [36.6839, 24.506], [36.6838, 24.5079], [36.6847, 24.5094], [36.686, 24.5093], [36.6854, 24.5106], [36.6862, 24.5117], [36.6871, 24.5117], [36.6878, 24.5127], [36.6874, 24.517], [36.6867, 24.5185], [36.688, 24.5232], [36.6871, 24.5241], [36.6864, 24.5281], [36.6852, 24.5298], [36.6853, 24.5318], [36.6872, 24.5351], [36.6902, 24.5374], [36.6908, 24.5391], [36.6936, 24.5384], [36.694, 24.543]],
};

/*
 * Os caminhos de barco: do hotel ao píer e dele pela costa, ~450 m mar adentro
 * (o contorno abaixo afastado para fora e suavizado, um ponto a cada ~1 km).
 * Kleftiko fica no caminho de Sykia: os dois barcos seguem a mesma costa sul.
 */
export const BOATS: Readonly<Record<string, readonly LatLon[]>> = {
  "sykia": [[36.6612, 24.4347], [36.661, 24.431], [36.6593, 24.4288], [36.6566, 24.4238], [36.6543, 24.4203], [36.6515, 24.416], [36.6495, 24.4119], [36.6483, 24.4081], [36.6478, 24.4044], [36.6481, 24.401], [36.6484, 24.3977], [36.6486, 24.3945], [36.6488, 24.3915], [36.649, 24.3885], [36.6492, 24.3855], [36.6496, 24.3824], [36.65, 24.3793], [36.6505, 24.376], [36.6507, 24.3718], [36.6504, 24.3665], [36.6498, 24.3602], [36.6488, 24.3528], [36.6477, 24.3458], [36.6465, 24.339], [36.6446, 24.3326], [36.6435, 24.3264], [36.6444, 24.3196], [36.6471, 24.3179], [36.6515, 24.3156], [36.6579, 24.3146], [36.6627, 24.3144], [36.6659, 24.3149], [36.6685, 24.317], [36.668, 24.321]],
  "kleftiko": [[36.6612, 24.4347], [36.661, 24.431], [36.6593, 24.4288], [36.6566, 24.4238], [36.6543, 24.4203], [36.6515, 24.416], [36.6495, 24.4119], [36.6483, 24.4081], [36.6478, 24.4044], [36.6481, 24.401], [36.6484, 24.3977], [36.6486, 24.3945], [36.6488, 24.3915], [36.649, 24.3885], [36.6492, 24.3855], [36.6496, 24.3824], [36.65, 24.3793], [36.6505, 24.376], [36.6507, 24.3718], [36.6504, 24.3665], [36.6498, 24.3602], [36.6488, 24.3528], [36.6481, 24.347], [36.6477, 24.3426], [36.6476, 24.3396], [36.6488, 24.3358], [36.652, 24.333]],
};

/*
 * O contorno real de Milos (costa do OpenStreetMap simplificada a ~200 m),
 * polígono fechado. Serve para enquadrar a ilha e saber o que é terra; o
 * desenho na tela é a imagem de relevo.
 */
export const OUTLINE: readonly LatLon[] = [
  [36.725, 24.4477], [36.7224, 24.4577], [36.7036, 24.4699], [36.6963, 24.4625], [36.6898, 24.4486], [36.6893, 24.444],
  [36.693, 24.4421], [36.689, 24.4343], [36.6971, 24.4227], [36.6989, 24.425], [36.7025, 24.4219], [36.7011, 24.4012],
  [36.7033, 24.3987], [36.7036, 24.4054], [36.7037, 24.3981], [36.7076, 24.3928], [36.7183, 24.3909], [36.7249, 24.3978],
  [36.7287, 24.3932], [36.7334, 24.397], [36.7363, 24.3948], [36.7326, 24.3902], [36.7338, 24.3789], [36.7309, 24.3714],
  [36.7401, 24.3645], [36.7467, 24.3536], [36.7512, 24.3542], [36.7502, 24.3513], [36.7427, 24.3463], [36.7442, 24.3417],
  [36.7393, 24.3373], [36.7375, 24.3436], [36.7303, 24.3351], [36.727, 24.3367], [36.7271, 24.3415], [36.7221, 24.3401],
  [36.7218, 24.3357], [36.7195, 24.337], [36.7158, 24.3322], [36.7178, 24.3271], [36.715, 24.325], [36.71, 24.3356],
  [36.7042, 24.337], [36.699, 24.335], [36.6958, 24.3253], [36.6924, 24.3284], [36.6901, 24.3239], [36.6883, 24.3293],
  [36.6802, 24.3325], [36.6662, 24.3184], [36.646, 24.3216], [36.6459, 24.3301], [36.6511, 24.3317], [36.6533, 24.3385],
  [36.6516, 24.3425], [36.6553, 24.3621], [36.6528, 24.3662], [36.6558, 24.3691], [36.6535, 24.3834], [36.6587, 24.3961],
  [36.6556, 24.3977], [36.6591, 24.4022], [36.6576, 24.4118], [36.6553, 24.4118], [36.6588, 24.4139], [36.6631, 24.4276],
  [36.6588, 24.4347], [36.6659, 24.4368], [36.6697, 24.4441], [36.6692, 24.4487], [36.6661, 24.4495], [36.6679, 24.4616],
  [36.6575, 24.4721], [36.6658, 24.4796], [36.6639, 24.494], [36.67, 24.4966], [36.6692, 24.5091], [36.6747, 24.5139],
  [36.6738, 24.5236], [36.6704, 24.5269], [36.6745, 24.5273], [36.6824, 24.5397], [36.6902, 24.5415], [36.6929, 24.5459],
  [36.706, 24.5475], [36.7285, 24.5362], [36.7361, 24.5397], [36.7408, 24.531], [36.7495, 24.5346], [36.7501, 24.5389],
  [36.7564, 24.5435], [36.7558, 24.5475], [36.7579, 24.5456], [36.7562, 24.5393], [36.7611, 24.5292], [36.7653, 24.5251],
  [36.7685, 24.5279], [36.7691, 24.5238], [36.764, 24.5199], [36.7678, 24.5103], [36.7639, 24.5066], [36.7574, 24.508],
  [36.7528, 24.5019], [36.7551, 24.4999], [36.7526, 24.4965], [36.7546, 24.4908], [36.7502, 24.4898], [36.7493, 24.4818],
  [36.7424, 24.4773], [36.7417, 24.4667], [36.7467, 24.4524], [36.7519, 24.4523], [36.7488, 24.4438], [36.7558, 24.4408],
  [36.7581, 24.4266], [36.7609, 24.4254], [36.7666, 24.4309], [36.7737, 24.4288], [36.7693, 24.4208], [36.7715, 24.4106],
  [36.7639, 24.4093], [36.7548, 24.4131], [36.7536, 24.4053], [36.7503, 24.4058], [36.7483, 24.4119], [36.7368, 24.4171],
  [36.7219, 24.4319], [36.7202, 24.4358], [36.7247, 24.4411],
];
