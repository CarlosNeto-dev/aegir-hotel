import {
  AIRPORT_DRIVE_MIN,
  CHECK_IN,
  CHECK_OUT,
  POOL_LENGTH_M,
  PORT_DRIVE_MIN,
  SPA_ROOMS,
} from "./hotel-info";
import { capitalize, numberWords } from "./number-words";
import { SUITE_DETAILS, type SuiteCode, type SuiteDetails } from "./suite-details";

export { photoSrc, thumbSrc } from "./photo-paths";

/* Uma linha de fato: rótulo e valor ("Área", "60 m²"). */
export type Fact = readonly [label: string, value: string];

/* O recorte de uma foto: os pontos do polígono, em % da largura e da altura. */
export type Shard = readonly (readonly [x: number, y: number])[];

/* De que lista o lugar vem: o percurso, uma acomodação ou os outros lugares. */
export type PlaceGroup = "journey" | "suite" | "extra";

/* Um lugar do hotel: a foto, o recorte e os textos dele. */
export type Place = {
  id: string;
  slug: string;
  photo: string;
  group: PlaceGroup;
  title: string;
  kicker: string;
  headline?: readonly [plain: string, accent: string];
  summary: string;
  description: string;
  highlights: readonly string[];
  facts: readonly Fact[];
  shard: Shard;
};

/* As formas de recorte das fotos (clip-path, em %). Vários lugares repetem a mesma. */
const SHARDS = {
  hotel: [[6, 4], [62, 0], [100, 14], [92, 72], [70, 100], [16, 93], [0, 56]],
  entrance: [[0, 18], [42, 0], [100, 8], [93, 60], [100, 100], [34, 91], [8, 100]],
  lobby: [[14, 0], [100, 6], [88, 44], [100, 92], [50, 100], [0, 84], [7, 36]],
  pool: [[0, 8], [70, 0], [100, 30], [95, 100], [30, 93], [0, 100], [5, 50]],
  restaurant: [[10, 0], [86, 10], [100, 58], [80, 100], [20, 95], [0, 66], [5, 20]],
  spa: [[0, 12], [30, 0], [100, 4], [100, 70], [74, 100], [8, 92], [2, 46]],
  lookout: [[18, 0], [100, 0], [92, 40], [100, 86], [40, 100], [0, 90], [8, 30]],
  model: [[0, 6], [44, 0], [100, 10], [100, 70], [70, 100], [10, 92], [3, 50]],
} as const satisfies Record<string, Shard>;

/* O hotel inteiro: o primeiro lugar de PLACES e do anel (RING_PLACES). */
const HOTEL_PLACE = {
  id: "hotel",
  slug: "hotel",
  photo: "aerial-sunset",
  group: "journey",
  title: "O hotel",
  kicker: "Exterior",
  headline: ["Todo dia termina ", "no mar."],
  summary:
    "Volumes baixos de cal descem a falésia em terraços, do pavilhão de chegada até uma enseada de areia clara, na costa sudoeste de Milos.",
  description: `O Aegir fica numa falésia voltada para o oeste, na costa sudoeste de Milos. No alto está o pavilhão de chegada; abaixo dele, o edifício principal, com o lobby aberto, os restaurantes e o Spa Termal encaixado na rocha. As suítes e vilas descem em terraços, e a cobertura de cada uma é o terraço de quem está acima. Lá embaixo, a enseada tem o Beach Club e o píer. Um funicular liga o topo à praia. O hotel abre o ano todo.`,
  highlights: [
    "Suítes e vilas em terraços sobre a enseada",
    "Enseada com Beach Club e píer",
    "Spa Termal encaixado na rocha",
    "Funicular do alto da falésia até a praia",
    "Fachada voltada para o oeste: o sol se põe no mar",
  ],
  facts: [
    ["Onde", "costa sudoeste de Milos"],
    ["Arquitetura", "moderno-cicládica"],
    ["Fachada", "voltada para o oeste"],
  ],
  shard: SHARDS.hotel,
} as const satisfies Place;

/* Os seis lugares do percurso, na ordem em que um hóspede passa por eles. */
const JOURNEY = [
  {
    id: "arrival",
    slug: "chegada",
    photo: "arrival-pavilion",
    group: "journey",
    title: "A chegada",
    kicker: "Alto da falésia",
    headline: ["Primeiro o pátio, ", "depois o mar."],
    summary:
      "Um pátio de cascalho entre oliveiras, um pavilhão baixo de cal e, no vão do meio, a primeira faixa de mar.",
    description:
      "O carro sobe pela costa e para num pátio de cascalho claro, entre oliveiras antigas e canteiros baixos. O pavilhão é de cal, com pilares de bronze escovado e um muro de pedra vulcânica. Pelo vão do meio já se vê uma faixa de mar; o resto aparece aos poucos, enquanto você atravessa. Não há balcão: um anfitrião recebe você aqui, e o check-in é feito na própria suíte. A bagagem desce pelo funicular.",
    highlights: [
      "Pátio de cascalho entre oliveiras",
      "Pavilhão de cal com pilares de bronze",
      "Anfitrião na chegada, sem balcão",
      "Funicular do topo até a praia",
      "Heliponto e píer para quem chega pelo ar ou pelo mar",
    ],
    facts: [
      ["Aeroporto de Milos", `${AIRPORT_DRIVE_MIN} min de carro`],
      ["De Atenas", "voo de cerca de 40 min"],
      ["Helicóptero", "cerca de 50 min de Atenas"],
      ["Pelo mar", `ferry até Adamas, a ${PORT_DRIVE_MIN} min de carro`],
    ],
    shard: SHARDS.entrance,
  },
  {
    id: "lobby",
    slug: "lobby",
    photo: "lobby",
    group: "journey",
    title: "Lobby",
    kicker: "Edifício principal",
    headline: ["Um salão aberto ", "para o horizonte."],
    summary:
      "Pé-direito duplo, um bloco de pedra bruta para os anfitriões, sofás de linho e um vão inteiro aberto para o espelho d’água e o mar.",
    description:
      "O lobby é um salão de pé-direito duplo, de cal e pedra clara, sem porta entre o dentro e o fora: o vão do fundo abre para um espelho d’água e, depois dele, o Egeu. De um lado, um bloco de pedra bruta serve de apoio aos anfitriões; do outro, sofás de linho em volta de mesas baixas e uma tela grande em tons de azul. Oliveiras em vasos de cerâmica marcam o caminho até o terraço. Daqui saem o funicular e os caminhos para os restaurantes e o Spa Termal.",
    highlights: [
      "Vão aberto para o espelho d’água e o mar",
      "Bloco de pedra bruta dos anfitriões",
      "Estar com sofás de linho e mesas baixas",
      "Pintura de grande formato na parede",
      "Acesso ao funicular, aos restaurantes e ao spa",
    ],
    facts: [
      ["Anfitriões", "24 horas"],
      ["Check-in", `na suíte, a partir das ${CHECK_IN}`],
      ["Check-out", `até as ${CHECK_OUT}`],
      ["Antes ou depois", "lounge e vestiário"],
    ],
    shard: SHARDS.lobby,
  },
  {
    id: "pool",
    slug: "piscina",
    photo: "main-pool",
    group: "journey",
    title: "Piscina principal",
    kicker: "Terraço da piscina",
    headline: ["A água termina ", "onde começa o mar."],
    summary:
      "Uma borda infinita voltada para o oeste, espreguiçadeiras de madeira com toalhas enroladas e oliveiras iluminadas quando o sol desce.",
    description:
      "A piscina principal corre ao longo da falésia e termina numa borda infinita, de frente para o poente: no fim da tarde, a água fica da cor do céu. No deck de pedra, espreguiçadeiras de madeira com almofadas claras, toalhas enroladas e mesinhas de pedra. Atrás, oliveiras e os volumes brancos das suítes subindo a encosta. Além dela, o hotel tem uma piscina só para adultos e uma piscina infantil sombreada.",
    highlights: [
      "Borda infinita voltada para o poente",
      "Espreguiçadeiras com toalhas no deck",
      "Piscina só para adultos, em outro terraço",
      "Piscina infantil sombreada",
      "Ao lado do Restaurante do dia",
    ],
    facts: [
      ["Comprimento", `${POOL_LENGTH_M} m`],
      ["Borda", "infinita, voltada para o oeste"],
      ["Horário", "7h às 21h"],
      ["Outras piscinas", "adultos e infantil"],
    ],
    shard: SHARDS.pool,
  },
  {
    id: "restaurant",
    slug: "restaurante",
    photo: "signature-restaurant",
    group: "journey",
    title: "Restaurante de assinatura",
    kicker: "Jantar",
    headline: ["Jantar ", "com o mar do lado."],
    summary:
      "Mesas redondas com toalha de linho, velas e uma oliveira iluminada, num terraço coberto sobre a enseada. Cozinha egeia contemporânea, só no jantar.",
    description:
      "O restaurante de assinatura fica num terraço coberto, com um muro baixo de pedra entre as mesas e a falésia. São 45 lugares, em mesas redondas com toalha de linho e velas. A cozinha é egeia e contemporânea, feita pelo chef residente com o peixe do dia e os produtos das Cíclades. O jantar começa com o céu ainda aceso sobre o mar e termina com as luzes dos terraços lá embaixo. Os vinhos vêm da Adega, escavada na rocha.",
    highlights: [
      "Cozinha egeia contemporânea, com chef residente",
      "Terraço coberto sobre a enseada",
      "Peixe do dia e produtos das Cíclades",
      "Carta de vinhos gregos da Adega",
      "Reserva recomendada",
    ],
    facts: [
      ["Cozinha", "egeia contemporânea"],
      ["Lugares", "45"],
      ["Jantar", "19h às 23h"],
      ["Reserva", "recomendada"],
    ],
    shard: SHARDS.restaurant,
  },
  {
    id: "spa",
    slug: "spa",
    photo: "thermal-spa",
    group: "journey",
    title: "Spa Termal",
    kicker: "Bem-estar",
    headline: ["Água morna, ", "rocha em volta."],
    summary: "Uma piscina termal dentro da rocha, com o vapor subindo da água e uma abertura inteira para o mar.",
    description: `O Spa Termal foi encaixado na falésia: as paredes da piscina termal são a própria rocha, e a água morna segue até uma abertura voltada para o mar. Em volta dela ficam a sauna, o hammam, a piscina fria e a sala de sal. São ${numberWords(SPA_ROOMS, true)} salas de tratamento, três para casal e duas ao ar livre, em pátios murados com oliveiras. O spa tem ainda uma academia e um pavilhão de yoga sobre o mar, e monta programas de sono.`,
    highlights: [
      "Piscina termal dentro da rocha",
      "Sauna, hammam, piscina fria e sala de sal",
      `${capitalize(numberWords(SPA_ROOMS, true))} salas de tratamento, três para casal`,
      "Academia e pavilhão de yoga sobre o mar",
      "Programas de sono",
    ],
    facts: [
      ["Área", "cerca de 2.000 m²"],
      ["Salas", `${SPA_ROOMS}, três para casal`],
      ["Circuito", "termal, sauna, hammam e sal"],
      ["Horário", "9h às 21h"],
    ],
    shard: SHARDS.spa,
  },
  {
    id: "lookout",
    slug: "mirante",
    photo: "pergola-lookout",
    group: "journey",
    title: "Mirante",
    kicker: "Bar do Pôr do Sol",
    headline: ["O sol desce ", "na sua frente."],
    summary: "No ponto mais alto do hotel, um bar de pedra debaixo de uma pérgola, sofás baixos e o sol entrando no mar.",
    description:
      "O Mirante é o ponto mais alto do hotel. Debaixo de uma pérgola escura fica o Bar do Pôr do Sol, com balcão de pedra iluminado por baixo e banquetas de madeira; em volta, sofás baixos, mesas redondas e velas. A fachada inteira olha para o oeste, então o sol desce no mar bem na sua frente, enquanto os terraços das suítes acendem na encosta. O bar abre às 17h e vai até a 1h.",
    highlights: [
      "Bar do Pôr do Sol, das 17h à 1h",
      "Pérgola sobre o balcão de pedra",
      "Sofás baixos e mesas com velas",
      "Vista dos terraços e da enseada",
      "Voltado para o oeste, de frente para o poente",
    ],
    facts: [
      ["Bar", "das 17h à 1h"],
      ["Vista", "oeste, sobre a enseada"],
      ["Poente", "no mar"],
      ["Acesso", "pelo funicular ou pelos terraços"],
    ],
    shard: SHARDS.lookout,
  },
] as const satisfies readonly Place[];

/* Os outros lugares do hotel: aparecem na galeria e na faixa do rodapé. */
const EXTRAS = [
  {
    id: "beach-club",
    slug: "beach-club",
    photo: "beach-club",
    group: "extra",
    title: "Beach Club da Enseada",
    kicker: "Enseada · almoço",
    summary:
      "Na areia da enseada: espreguiçadeiras debaixo de guarda-sóis de lona, uma pérgola de madeira para o almoço e a água clara a poucos passos.",
    description:
      "O Beach Club fica na areia da enseada, encostado na falésia branca. De manhã, as espreguiçadeiras de madeira já estão montadas debaixo dos guarda-sóis de lona, com serviço de praia. Ao meio-dia a grelha acende, e o peixe do dia é servido em 60 lugares debaixo de uma pérgola de madeira. Do píer saem os caiaques, as pranchas de SUP, o snorkel, o mergulho, a vela e o barco elétrico do hotel.",
    highlights: [
      "Espreguiçadeiras e guarda-sóis com serviço de praia",
      "Almoço de peixe do dia e grelha",
      "Caiaque, SUP, snorkel, mergulho e vela",
      "Píer do barco elétrico do hotel",
      "Funicular até o alto da falésia",
    ],
    facts: [
      ["Lugares", "60, debaixo da pérgola"],
      ["Almoço", "12h às 17h"],
      ["Praia", "serviço das 9h às 19h"],
      ["Mar", "caiaque, SUP, snorkel, mergulho e vela"],
    ],
    shard: SHARDS.model,
  },
  {
    id: "all-day",
    slug: "restaurante-do-dia",
    photo: "all-day-terrace",
    group: "extra",
    title: "Restaurante do dia",
    kicker: "Terraço · da manhã à noite",
    summary:
      "Café da manhã debaixo de uma pérgola de junco: pão, figos, tomates e iogurte sobre um balcão de pedra, com a enseada ao fundo.",
    description:
      "É onde o dia começa. O Restaurante do dia tem um salão e um terraço coberto por uma pérgola de junco, com mesas de carvalho e vista para a enseada e a rocha branca. O café da manhã, incluído em todas as categorias, é servido num balcão de pedra: pão da casa, figos, tomates, azeitonas, iogurte e mel. Depois vêm o almoço e um jantar leve. São 90 lugares, entre o salão e o terraço.",
    highlights: [
      "Café da manhã incluído em todas as categorias",
      "Terraço coberto com vista para a enseada",
      "Almoço e jantar leve",
      "Produtos das Cíclades no balcão",
      "90 lugares, entre o salão e o terraço",
    ],
    facts: [
      ["Café da manhã", "7h às 11h"],
      ["Almoço", "12h30 às 16h"],
      ["Jantar leve", "19h às 22h30"],
      ["Lugares", "90"],
    ],
    shard: SHARDS.restaurant,
  },
  {
    id: "cellar",
    slug: "adega",
    photo: "wine-cellar",
    group: "extra",
    title: "Adega",
    kicker: "Na rocha · jantar privativo",
    summary: "Uma sala escavada na rocha, com estantes de bronze cheias de vinhos gregos e uma única mesa de carvalho.",
    description:
      "A Adega foi escavada na rocha, e uma escada de pedra desce até ela. As paredes são a própria pedra, as estantes são de bronze e a luz vem de pendentes baixos e de velas. No centro, uma única mesa de carvalho para doze pessoas, usada em degustações e jantares privativos. A carta é só de vinhos gregos, das ilhas e do continente.",
    highlights: [
      "Sala escavada na rocha",
      "Uma mesa de carvalho para doze pessoas",
      "Carta só de vinhos gregos",
      "Degustações com hora marcada",
      "Jantar privativo sob reserva",
    ],
    facts: [
      ["Mesa", "única, para 12 pessoas"],
      ["Vinhos", "gregos, das ilhas e do continente"],
      ["Degustação", "às 18h, com hora marcada"],
      ["Jantar", "privativo, sob reserva"],
    ],
    shard: SHARDS.spa,
  },
  {
    id: "casa-do-mar",
    slug: "casa-do-mar",
    photo: "casa-do-mar",
    group: "extra",
    title: "Casa do Mar",
    kicker: "Ciência do mar",
    summary:
      "Uma sala com uma janela debaixo d’água: do outro lado do vidro, a pradaria de posidônia da enseada e os cardumes passando.",
    description:
      "A Casa do Mar é um pequeno centro de ciência oceânica dentro do hotel. A sala de observação tem uma janela comprida abaixo da linha d’água, e do outro lado do vidro está o fundo da enseada: a pradaria de posidônia, as pedras e os cardumes. A bióloga marinha do hotel explica o que se vê, mostra amostras no microscópio e conduz o programa de restauração da posidônia. Daqui saem também os mergulhos guiados.",
    highlights: [
      "Sala de observação do fundo da enseada",
      "Bióloga marinha residente",
      "Restauração das pradarias de posidônia",
      "Microscópios e coleção de amostras",
      "Mergulhos guiados a partir do píer",
    ],
    facts: [
      ["Aberta", "10h às 18h"],
      ["Visita guiada", "todos os dias, às 17h"],
      ["Para", "adultos e crianças"],
      ["Mergulho", "guiado, com hora marcada"],
    ],
    shard: SHARDS.lobby,
  },
  {
    id: "terraces",
    slug: "terracos",
    photo: "cliff-terraces",
    group: "extra",
    title: "Os terraços",
    kicker: "Exterior · do mar",
    summary:
      "O hotel visto da água: os volumes de cal subindo a falésia em degraus e, na areia, os guarda-sóis do Beach Club.",
    description:
      "Do mar, o desenho do hotel fica claro. Os volumes são baixos e cúbicos, de cal em branco-osso e areia, e sobem a falésia em degraus: a cobertura de cada um é o terraço de quem está acima. Muros de pedra vulcânica, oliveiras e buganvílias separam uma suíte da outra, e as piscinas são desencontradas para ninguém ver a do vizinho. Lá embaixo, na areia, ficam o Beach Club e as espreguiçadeiras.",
    highlights: [
      "Volumes baixos de cal, em degraus",
      "Muros de pedra vulcânica de Milos",
      "Oliveiras, alecrim e buganvílias entre as unidades",
      "Piscinas desencontradas",
      "Beach Club na areia",
    ],
    facts: [
      ["Arquitetura", "moderno-cicládica"],
      ["Materiais", "cal, pedra vulcânica, carvalho e bronze"],
      ["Jardim", "oliveiras, alecrim, tamargueiras e buganvílias"],
      ["Fachada", "voltada para o oeste"],
    ],
    shard: SHARDS.pool,
  },
  {
    id: "aerial",
    slug: "enseada-de-cima",
    photo: "aerial-view",
    group: "extra",
    title: "A enseada de cima",
    kicker: "Exterior · de cima",
    summary:
      "De cima: a piscina principal no alto, as vilas com as suas piscinas, o funicular descendo a falésia e a enseada de água clara.",
    description:
      "A vista do alto mostra como tudo se encaixa. No topo, a piscina principal, com o terraço do restaurante ao lado. Abaixo dela, as vilas, cada uma com a sua piscina e o seu jardim murado. À direita, o trilho do funicular desce a falésia até a estação da praia. E no fim, a enseada: uma faixa de areia clara entre rochas, com a água transparente sobre as manchas escuras de posidônia.",
    highlights: [
      `Piscina principal de ${POOL_LENGTH_M} metros`,
      "Vilas com piscina e jardim murado",
      "Funicular do topo até a praia",
      "Enseada de areia clara entre rochas",
      "Pradarias de posidônia no fundo",
    ],
    facts: [
      ["Funicular", "do topo à praia, sem degraus"],
      ["Enseada", "areia clara, entre rochas"],
      ["Energia", "solar, com baterias"],
      ["Água", "dessalinizada com energia solar"],
    ],
    shard: SHARDS.entrance,
  },
] as const satisfies readonly Place[];

/*
 * Cada tipo de acomodação com detalhes vira um lugar (tela de carregamento e
 * rodapé), que aparece antes de a API responder. O nome é da API: aqui o
 * título é só a legenda da primeira foto, o texto alternativo de reserva,
 * e o rodapé troca pelo nome quando o catálogo chega.
 */
function suitePlace(suite: SuiteDetails & { code: SuiteCode }): Place & { id: SuiteCode } {
  const { code, slug, kicker, summary, highlights, facts, shard, photos } = suite;
  const [first] = photos;
  return {
    id: code,
    slug,
    photo: first.img,
    group: "suite",
    title: first.caption,
    kicker,
    summary,
    description: summary,
    highlights,
    facts,
    shard,
  };
}

/* Os ids de todos os lugares, tirados das próprias listas. */
export type PlaceId =
  | typeof HOTEL_PLACE.id
  | (typeof JOURNEY)[number]["id"]
  | SuiteCode
  | (typeof EXTRAS)[number]["id"];

/* Todos os lugares: o hotel, o percurso, as acomodações e os outros, nessa ordem. */
export const PLACES: readonly (Place & { id: PlaceId })[] = [
  HOTEL_PLACE,
  ...JOURNEY,
  ...SUITE_DETAILS.map(suitePlace),
  ...EXTRAS,
];

export const HOTEL = HOTEL_PLACE;

export const JOURNEY_PLACES: readonly Place[] = JOURNEY;

/* O hotel e os seis lugares do percurso: o anel da abertura (OpeningSection). */
export const RING_PLACES: readonly Place[] = [HOTEL_PLACE, ...JOURNEY];

/* O lugar de um id; sem lugar com esse id, o hotel. */
export function getPlace(id: PlaceId): Place {
  return PLACES.find((place) => place.id === id) ?? HOTEL;
}

/* O recorte no formato que o polygon() do clip-path lê (a variável --shard). */
export function shardPath(shard: Shard): string {
  return shard.map(([x, y]) => `${x}% ${y}%`).join(", ");
}

/* Reais inteiros ("R$ 4.800") e com centavos ("R$ 4.800,50"). */
const WHOLE_REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const REAIS_AND_CENTS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/*
 * Um valor em reais, com a separação de milhar do pt-BR: "R$ 4.800". Os
 * centavos só aparecem quando o valor os tem: as diárias são inteiras. Um
 * valor que não é número (a API mandou algo estranho) vira um traço, nunca
 * "R$ NaN". O Intl põe um espaço que não quebra (U+00A0) depois do R$; aqui
 * ele volta a ser o espaço comum, o mesmo de antes, e quem precisa do preço
 * inteiro numa linha só cola as partes (o keepTogether das canceladas).
 */
export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return (Number.isInteger(value) ? WHOLE_REAIS : REAIS_AND_CENTS).format(value).replace(/ /g, " ");
}
