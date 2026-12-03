import type { PlaceId } from "./places";

export type PhotoCategory = "outside" | "common" | "suites";

export type Photo = {
  file: string;
  placeId: PlaceId;
  title: string;
  kicker: string;
  caption: string;
  category: PhotoCategory;
  /* A foto é do fim de tarde: a Galeria mostra o selo "Pôr do sol". */
  sunset?: boolean;
};

export const PHOTO_FILTERS = [
  { id: "all", label: "Todas" },
  { id: "outside", label: "Exterior" },
  { id: "common", label: "Áreas comuns" },
  { id: "suites", label: "Suítes" },
] as const;

export type PhotoFilterId = (typeof PHOTO_FILTERS)[number]["id"];

/* Toda foto do hotel, uma vez cada. A legenda diz o que a foto mostra. */
export const PHOTOS: readonly Photo[] = [
  {
    file: "aerial-sunset",
    placeId: "hotel",
    title: "O hotel ao pôr do sol",
    kicker: "O hotel",
    caption:
      "O hotel inteiro visto do alto, com o sol descendo no mar: os terraços das vilas e as suas piscinas, a enseada com o Beach Club e o píer, e o edifício principal no topo da falésia.",
    category: "outside",
    sunset: true,
  },
  {
    file: "aerial-view",
    placeId: "aerial",
    title: "A enseada de cima",
    kicker: "De cima",
    caption:
      "De cima, em pleno dia: a piscina principal no alto, as vilas com piscina, o trilho do funicular descendo a falésia e a enseada de água clara.",
    category: "outside",
  },
  {
    file: "cliff-terraces",
    placeId: "terraces",
    title: "Os terraços, do mar",
    kicker: "Do mar",
    caption:
      "O hotel visto da água, no fim da tarde: os volumes de cal subindo a falésia em degraus e, na areia, os guarda-sóis do Beach Club.",
    category: "outside",
  },
  {
    file: "night-cliff",
    placeId: "terraces",
    title: "Os terraços à noite",
    kicker: "Da enseada",
    caption:
      "O hotel à noite, visto da enseada: as suítes acesas com luz baixa, as piscinas iluminadas, o céu estrelado e o reflexo na água parada.",
    category: "outside",
  },
  {
    file: "arrival-pavilion",
    placeId: "arrival",
    title: "A chegada",
    kicker: "Alto da falésia",
    caption:
      "O pátio de cascalho entre oliveiras e o pavilhão de chegada, com a primeira faixa de mar aparecendo no vão do meio.",
    category: "outside",
  },
  {
    file: "funicular",
    placeId: "aerial",
    title: "O funicular",
    kicker: "Do topo à praia",
    caption:
      "A cabine de vidro e bronze descendo a falésia entre oliveiras, com a enseada lá embaixo: o píer, o barco e os guarda-sóis do Beach Club.",
    category: "outside",
  },
  {
    file: "materials-detail",
    placeId: "terraces",
    title: "Cal, pedra e carvalho",
    kicker: "De perto",
    caption:
      "De perto: a cal alisada à mão encontrando a pedra vulcânica, a porta de carvalho e a maçaneta de bronze escovado, na luz rasante da tarde.",
    category: "outside",
  },
  {
    file: "lobby",
    placeId: "lobby",
    title: "Lobby",
    kicker: "Edifício principal",
    caption:
      "O lobby de pé-direito duplo: o bloco de pedra dos anfitriões à esquerda, os sofás de linho à direita e o vão aberto para o espelho d’água e o mar.",
    category: "common",
  },
  {
    file: "main-pool",
    placeId: "pool",
    title: "Piscina principal",
    kicker: "Terraço da piscina",
    caption:
      "A borda infinita da piscina principal com o sol tocando o horizonte, e as espreguiçadeiras com toalhas enroladas ao longo do deck.",
    category: "common",
    sunset: true,
  },
  {
    file: "all-day-terrace",
    placeId: "all-day",
    title: "Café da manhã no terraço",
    kicker: "Restaurante do dia",
    caption:
      "O balcão de pedra do café da manhã, com pão, figos, tomates e iogurte, debaixo da pérgola de junco e de frente para a enseada.",
    category: "common",
  },
  {
    file: "beach-club",
    placeId: "beach-club",
    title: "Beach Club da Enseada",
    kicker: "Enseada",
    caption:
      "A areia da enseada em pleno dia: espreguiçadeiras debaixo dos guarda-sóis de lona, a pérgola do almoço e gente nadando na água clara.",
    category: "common",
  },
  {
    file: "electric-boat-kleftiko",
    placeId: "beach-club",
    title: "O barco em Kleftiko",
    kicker: "Barco do hotel",
    caption:
      "O barco elétrico do hotel ancorado em Kleftiko, entre os arcos de rocha branca, com dois hóspedes nadando na água turquesa.",
    category: "common",
  },
  {
    file: "signature-restaurant",
    placeId: "restaurant",
    title: "Restaurante de assinatura",
    kicker: "Jantar",
    caption:
      "O terraço do restaurante ao anoitecer: mesas redondas com toalha de linho e velas, a oliveira iluminada e o último brilho do céu sobre o mar.",
    category: "common",
  },
  {
    file: "wine-cellar",
    placeId: "cellar",
    title: "Adega",
    kicker: "Na rocha",
    caption:
      "A sala escavada na rocha: a mesa de carvalho posta à luz de velas, as estantes de bronze com os vinhos e a escada de pedra ao fundo.",
    category: "common",
  },
  {
    file: "thermal-spa",
    placeId: "spa",
    title: "Spa Termal: a piscina",
    kicker: "Spa Termal",
    caption:
      "A piscina termal dentro da rocha, com o vapor sobre a água, as espreguiçadeiras com toalhas dobradas e a abertura para o mar.",
    category: "common",
  },
  {
    file: "spa-room",
    placeId: "spa",
    title: "Spa Termal: sala de casal",
    kicker: "Spa Termal",
    caption:
      "Uma das salas de casal: duas macas cobertas de linho e o vidro aberto para um pátio murado, com uma oliveira.",
    category: "common",
  },
  {
    file: "casa-do-mar",
    placeId: "casa-do-mar",
    title: "Casa do Mar",
    kicker: "Ciência do mar",
    caption:
      "A sala de observação: a bióloga diante da janela submersa, com a pradaria de posidônia e os cardumes do outro lado do vidro, e os microscópios na mesa.",
    category: "common",
  },
  {
    file: "pergola-lookout",
    placeId: "lookout",
    title: "Mirante",
    kicker: "Bar do Pôr do Sol",
    caption:
      "O bar debaixo da pérgola com o sol entrando no mar, os sofás baixos e, na encosta, os terraços das suítes acendendo.",
    category: "common",
    sunset: true,
  },
  {
    file: "suite-cliff",
    placeId: "suite-falesia",
    title: "Suíte Falésia",
    kicker: "Terraços altos",
    caption:
      "Vista da cama: o vidro aberto, o terraço de pedra com duas espreguiçadeiras e o mar, com a TV que mostra arte na parede lateral.",
    category: "suites",
  },
  {
    file: "suite-bathroom",
    placeId: "suite-falesia",
    title: "Banho da Suíte Falésia",
    kicker: "Suíte Falésia",
    caption:
      "A banheira de pedra junto da janela, o chuveiro de teto atrás do vidro canelado, as duas cubas e a porta de carvalho da cabine do vaso.",
    category: "suites",
  },
  {
    file: "suite-cliff-pool",
    placeId: "suite-falesia-piscina",
    title: "Suíte Falésia com Piscina",
    kicker: "Terraços do meio",
    caption:
      "O terraço ao pôr do sol: a piscina de imersão no piso de pedra, as duas espreguiçadeiras de carvalho, o muro baixo com alecrim e o mar.",
    category: "suites",
    sunset: true,
  },
  {
    file: "suite-cliff-pool-interior",
    placeId: "suite-falesia-piscina",
    title: "O quarto da Suíte com Piscina",
    kicker: "Suíte Falésia com Piscina",
    caption: "A cama king com o banco aos pés, a poltrona junto ao vidro e, lá fora, as espreguiçadeiras e a piscina.",
    category: "suites",
  },
  {
    file: "villa-cove",
    placeId: "villa-enseada",
    title: "Villa Enseada",
    kicker: "Sobre a enseada",
    caption:
      "O deck ao pôr do sol: a piscina infinita, a mesa debaixo da pérgola, o sofá à sombra da oliveira e o quarto aceso.",
    category: "suites",
    sunset: true,
  },
  {
    file: "villa-living",
    placeId: "villa-enseada",
    title: "A sala da Villa Enseada",
    kicker: "Villa Enseada",
    caption:
      "A sala com a parede de vidro recolhida: o sofá de linho, a mesa baixa de pedra e a piscina no mesmo nível do piso.",
    category: "suites",
  },
  {
    file: "villa-family",
    placeId: "villa-familia",
    title: "Villa Família",
    kicker: "Jardins da encosta",
    caption:
      "A vila vista do jardim: os dois volumes de cal, a pérgola com a mesa de jantar e o sofá entre eles, a piscina, a lavanda e a falésia ao fundo.",
    category: "suites",
  },
  {
    file: "villa-family-bedroom",
    placeId: "villa-familia",
    title: "O segundo quarto da Villa Família",
    kicker: "Villa Família",
    caption:
      "Duas camas de solteiro de frente para a janela, a oliveira e o mar; à direita, a porta do banho próprio do quarto.",
    category: "suites",
  },
  {
    file: "beach-pavilion",
    placeId: "pavilhao-praia",
    title: "Pavilhão da Praia",
    kicker: "Na areia",
    caption: "O pavilhão visto da água: o quarto aberto para o deck, a piscina com borda de pedra e a falésia atrás.",
    category: "suites",
  },
  {
    file: "beach-pavilion-interior",
    placeId: "pavilhao-praia",
    title: "O quarto do Pavilhão da Praia",
    kicker: "Pavilhão da Praia",
    caption: "Da cama: o vidro aberto inteiro para a areia e a água clara da enseada, com a cortina de linho de lado.",
    category: "suites",
  },
  {
    file: "residence-aegir",
    placeId: "residencia-aegir",
    title: "Residência Aegir",
    kicker: "Ponta da falésia",
    caption:
      "O terraço ao pôr do sol: a piscina de 18 metros na borda da falésia, a mesa longa debaixo da pérgola e o sofá de pedra.",
    category: "suites",
    sunset: true,
  },
  {
    file: "residence-living",
    placeId: "residencia-aegir",
    title: "A sala da Residência Aegir",
    kicker: "Residência Aegir",
    caption:
      "A sala e a cozinha de chef: a ilha de pedra vulcânica, a mesa de carvalho e o vidro aberto para a piscina e o mar.",
    category: "suites",
    sunset: true,
  },
];
