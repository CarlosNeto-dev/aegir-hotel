import type { AccommodationType } from "../api/endpoints/accommodations";
import { ADAPTED_UNITS } from "./hotel-info";
import { capitalize, fillTemplate, numberWords } from "./number-words";
import { photoSrc } from "./photo-paths";
import type { Fact, Shard } from "./places";

/*
 * O que a API não traz de cada tipo de acomodação: as fotos extras, a planta,
 * a tecnologia, as unidades. A chave é o `codigo` da API.
 *
 * Quem manda é a API: nome, diária, capacidade, foto principal, descrição e
 * amenidades vêm sempre dela (withDetails). Um código sem detalhes aqui
 * (os antigos duna, mare e terraco, por exemplo) mostra só os campos da API.
 */

export type SuitePhoto = { img: string; room: string; caption: string };

export type SuiteDetails = {
  code: string;
  slug: string;
  photo: string;
  title: string;
  /* O artigo do nome ("a Suíte", "o Pavilhão"), para frases como "na Suíte Falésia". */
  article: "a" | "o";
  kicker: string;
  summary: string;
  description: string;
  highlights: readonly string[];
  facts: readonly Fact[];
  shard: Shard;
  units: number;
  capacity: number;
  capacityLabel: string;
  adultsOnly: boolean;
  area: { interior: number; exterior: number | null; exteriorLabel: string };
  extras: { bath: string; outside: string; pool: string };
  photos: readonly SuitePhoto[];
  features: readonly string[];
  tech: readonly string[];
  sequence: readonly string[];
  plan: readonly string[];
};

const TECH = {
  tv65: "TV de 65\" na parede lateral, que mostra arte quando está desligada",
  tv77: "TV de 77\" na sala, que mostra arte quando está desligada",
  cast: "Espelhamento do celular na TV por QR code",
  scenes: "Teclas de cena na cabeceira e um botão que desliga tudo sem sair da cama",
  light: "Luz que muda de temperatura ao longo do dia",
  shades: "Cortinas e blackout motorizados",
  air: "Ar-condicionado com sensor de CO₂ e modo eco quando o quarto está vazio",
  net: "Wi-Fi 7 e tomadas USB-C na cama, na mesa e no sofá",
  key: "Chave no celular ou no cartão",
} as const;

/*
 * Os textos podem ter {units}, {unitsCount}, {capacity}, {adapted} e
 * {Adapted}: saem dos campos units e capacity e de ADAPTED_UNITS (withCounts).
 */
const SOURCE = [
  {
    code: "suite-falesia",
    slug: "suite-falesia",
    photo: "suite-cliff",
    title: "Suíte Falésia",
    article: "a",
    kicker: "Terraços altos",
    summary:
      "A cama fica de frente para o mar: o vidro corre inteiro e o quarto continua num terraço de pedra com duas espreguiçadeiras, voltado para o poente.",
    description:
      "É a suíte de entrada do Aegir. Um foyer esconde a cama de quem abre a porta; depois vêm o closet e o banho, com banheira junto da janela, chuveiro de teto atrás do vidro canelado, duas cubas de pedra e o vaso numa cabine fechada. No quarto, a cama king olha para o mar, com uma poltrona junto ao vidro e a TV na parede lateral. Lá fora, o terraço de pedra tem duas espreguiçadeiras e um muro baixo entre você e a falésia.",
    highlights: [
      "Cama king de frente para o mar",
      "Terraço de pedra com duas espreguiçadeiras",
      "Banheira junto da janela e chuveiro de teto",
      "Vaso em cabine fechada, com ducha higiênica",
      "{Adapted} unidades adaptadas, sem degraus",
    ],
    facts: [
      ["Área", "60 m² + terraço de 25 m²"],
      ["Hóspedes", "2 adultos + 1 berço"],
      ["Cama", "king, de frente para o mar"],
      ["Unidades", "{unitsCount}, {adapted} delas adaptadas"],
    ],
    shard: [[0, 4], [68, 0], [100, 30], [94, 100], [22, 95], [3, 62], [8, 30]],
    units: 24,
    capacity: 2,
    capacityLabel: "2 adultos + 1 berço",
    adultsOnly: false,
    area: { interior: 60, exterior: 25, exteriorLabel: "terraço" },
    extras: {
      bath: "Banheira e chuveiro de teto",
      outside: "Terraço com 2 espreguiçadeiras",
      pool: "Sem piscina privativa",
    },
    photos: [
      {
        img: "suite-cliff",
        room: "quarto",
        caption: "Vista da cama: o vidro aberto, o terraço de pedra com duas espreguiçadeiras e o mar.",
      },
      {
        img: "suite-bathroom",
        room: "banho",
        caption:
          "A banheira de pedra junto da janela, o chuveiro de teto atrás do vidro canelado, as duas cubas e a porta da cabine do vaso.",
      },
    ],
    features: [
      "Cama king com roupa de linho",
      "Terraço de 25 m² com duas espreguiçadeiras",
      "Banho com banheira, chuveiro de teto e duas cubas",
      "Foyer e closet na entrada",
      "Minibar não alcoólico incluído",
      "Arrumação duas vezes ao dia",
      "Berço montado sob pedido",
    ],
    tech: [TECH.tv65, TECH.scenes, TECH.light, TECH.shades, TECH.air, TECH.key],
    sequence: ["Foyer", "Closet", "Banho", "Quarto", "Estar", "Terraço"],
    plan: [
      "O foyer esconde a cama de quem abre a porta",
      "Vaso em cabine fechada, com porta e ducha higiênica",
      "Banho com duas cubas, banheira junto da janela e chuveiro de teto atrás do vidro",
      "Cama de frente para o mar",
      "Estar junto ao vidro; a TV fica na parede lateral, nunca na frente da janela",
      "Terraço no mesmo eixo do quarto",
    ],
  },
  {
    code: "suite-falesia-piscina",
    slug: "suite-falesia-com-piscina",
    photo: "suite-cliff-pool",
    title: "Suíte Falésia com Piscina",
    article: "a",
    kicker: "Terraços do meio",
    summary:
      "Mais espaço e um terraço quase do tamanho do quarto: uma piscina de imersão aquecida na borda da falésia, duas espreguiçadeiras e um muro de pedra com alecrim.",
    description:
      "Fica nos terraços do meio da encosta e é só para adultos. O quarto segue a ordem das outras suítes, com foyer, closet, banho e a cama king de frente para o mar, e ganha um banco aos pés da cama e uma poltrona junto ao vidro. No terraço, uma piscina de imersão aquecida, de cerca de 8 m², termina numa borda sobre a enseada, ao lado de duas espreguiçadeiras de carvalho e de um muro baixo de pedra com alecrim. As piscinas dos terraços são desencontradas: ninguém vê a do vizinho.",
    highlights: [
      "Piscina de imersão aquecida, na borda do terraço",
      "Terraço de pedra com duas espreguiçadeiras",
      "Cama king de frente para o mar",
      "Banho com banheira e chuveiro de teto",
      "Só para adultos",
    ],
    facts: [
      ["Área", "70 m² + terraço de 45 m²"],
      ["Hóspedes", "2 adultos"],
      ["Cama", "king, de frente para o mar"],
      ["Piscina", "aquecida, cerca de 8 m²"],
    ],
    shard: [[8, 0], [100, 10], [90, 62], [100, 100], [38, 93], [0, 80], [6, 30]],
    units: 16,
    capacity: 2,
    capacityLabel: "2 adultos",
    adultsOnly: true,
    area: { interior: 70, exterior: 45, exteriorLabel: "terraço" },
    extras: {
      bath: "Banheira e chuveiro de teto",
      outside: "Terraço de pedra com alecrim",
      pool: "De imersão, aquecida, cerca de 8 m²",
    },
    photos: [
      {
        img: "suite-cliff-pool",
        room: "piscina",
        caption:
          "O terraço ao pôr do sol: a piscina de imersão no piso de pedra, as duas espreguiçadeiras de carvalho, o muro baixo com alecrim e o mar.",
      },
      {
        img: "suite-cliff-pool-interior",
        room: "quarto",
        caption: "A cama king com o banco aos pés, a poltrona junto ao vidro e, lá fora, as espreguiçadeiras e a piscina.",
      },
      {
        img: "suite-bathroom",
        room: "banho",
        caption:
          "O banho segue o da Suíte Falésia: banheira junto da janela, chuveiro de teto, duas cubas e o vaso em cabine fechada.",
      },
    ],
    features: [
      "Piscina de imersão aquecida, de cerca de 8 m²",
      "Terraço de 45 m² com duas espreguiçadeiras",
      "Cama king, banco aos pés da cama e poltrona junto ao vidro",
      "Banho com banheira, chuveiro de teto e duas cubas",
      "Minibar não alcoólico incluído",
      "Arrumação duas vezes ao dia",
    ],
    tech: [
      TECH.tv65,
      TECH.scenes,
      TECH.light,
      TECH.shades,
      "Piscina aquecida por bomba de calor geotérmica",
      TECH.net,
    ],
    sequence: ["Foyer", "Closet", "Banho", "Quarto", "Estar", "Terraço", "Piscina"],
    plan: [
      "O foyer esconde a cama de quem abre a porta",
      "Vaso em cabine fechada, com porta e ducha higiênica",
      "Cama de frente para o mar, com o estar junto ao vidro",
      "A TV fica na parede lateral, nunca na frente da janela",
      "Quarto, terraço e piscina no mesmo eixo",
      "Piscina na borda do terraço, fora da vista dos vizinhos",
    ],
  },
  {
    code: "villa-enseada",
    slug: "villa-enseada",
    photo: "villa-cove",
    title: "Villa Enseada",
    article: "a",
    kicker: "Sobre a enseada",
    summary:
      "Uma casa de um quarto com sala própria: a parede de vidro recolhe inteira e a sala continua no deck, até uma piscina infinita sobre a enseada.",
    description:
      "A Villa Enseada é uma casa de um quarto, com sala e deck próprios. Na sala, um sofá de linho, uma mesa baixa de pedra e uma mesa de jantar de carvalho; a parede de vidro recolhe inteira e o piso segue para fora no mesmo nível. O deck tem uma piscina infinita de 25 m², uma mesa debaixo da pérgola e um sofá largo à sombra da oliveira. O quarto abre para o mesmo deck, com a cama de frente para o mar. Recebe até {capacity} pessoas, com uma cama extra montada na sala.",
    highlights: [
      "Piscina infinita sobre a enseada",
      "Sala com parede de vidro que recolhe inteira",
      "Deck com mesa de jantar e sofá à sombra",
      "Quarto com cama king de frente para o mar",
      "Anfitrião da vila por mensagem, a qualquer hora",
    ],
    facts: [
      ["Área", "160 m² + deck de 80 m²"],
      ["Hóspedes", "até 3"],
      ["Cama", "king, de frente para o mar"],
      ["Piscina", "infinita, 25 m²"],
    ],
    shard: [[4, 10], [62, 0], [100, 18], [100, 86], [58, 100], [10, 96], [0, 50]],
    units: 10,
    capacity: 3,
    capacityLabel: "até 3 hóspedes",
    adultsOnly: false,
    area: { interior: 160, exterior: 80, exteriorLabel: "deck" },
    extras: {
      bath: "Banheira e chuveiro de teto",
      outside: "Deck com mesa e sofá à sombra",
      pool: "Infinita, 25 m²",
    },
    photos: [
      {
        img: "villa-cove",
        room: "exterior",
        caption:
          "O deck ao pôr do sol: a piscina infinita, a mesa debaixo da pérgola, o sofá à sombra da oliveira e o quarto aceso.",
      },
      {
        img: "villa-living",
        room: "sala",
        caption:
          "A sala com a parede de vidro recolhida: o sofá de linho, a mesa baixa de pedra e a piscina no mesmo nível do piso.",
      },
    ],
    features: [
      "Piscina infinita de 25 m²",
      "Deck de 80 m² com mesa de jantar e sofá à sombra",
      "Sala com sofá, mesa de jantar e parede de vidro que recolhe",
      "Quarto com cama king e closet",
      "Banho com banheira e chuveiro de teto",
      "Cama extra montada na sala para o terceiro hóspede",
      "Check-in feito na própria vila",
    ],
    tech: [TECH.tv77, TECH.cast, TECH.scenes, TECH.shades, TECH.air, TECH.key],
    sequence: ["Entrada", "Sala", "Quarto", "Closet", "Banho", "Deck", "Piscina"],
    plan: [
      "Sala e quarto abrem para o mesmo deck",
      "Piso no mesmo nível dentro e fora, sem degrau",
      "Cama de frente para o mar",
      "Banho com banheira, chuveiro de teto e vaso em cabine fechada",
      "A TV fica numa parede lateral da sala, nunca na frente do vidro",
      "Piscina na borda do deck, fora da vista dos vizinhos",
    ],
  },
  {
    code: "villa-familia",
    slug: "villa-familia",
    photo: "villa-family",
    title: "Villa Família",
    article: "a",
    kicker: "Jardins da encosta",
    summary:
      "Dois quartos, cada um com o seu banho, uma copa e um jardim de oliveiras e lavanda em volta da piscina. Feita para quem viaja com crianças.",
    description:
      "A Villa Família tem dois quartos, cada um com banho próprio: ninguém divide o chuveiro. Entre eles ficam a sala, debaixo de uma pérgola com a mesa de jantar e um sofá, e uma copa, para o lanche das crianças e o café fora de hora. Lá fora, uma piscina de 35 m² e um jardim seco de cascalho, com oliveiras, lavanda e alecrim, fechado por um muro de pedra. Recebe até {capacity} pessoas. O clube infantil do hotel recebe crianças de 4 a 12 anos, e o funicular desce até a praia sem degraus.",
    highlights: [
      "Dois quartos, cada um com banho próprio",
      "Piscina num jardim de oliveiras e lavanda",
      "Copa para refeições rápidas",
      "Pérgola com mesa de jantar ao ar livre",
      "Clube infantil para crianças de 4 a 12 anos",
    ],
    facts: [
      ["Área", "240 m² + jardim de 120 m²"],
      ["Hóspedes", "até 5"],
      ["Cama", "king, duas de solteiro e uma extra"],
      ["Piscina", "35 m², no jardim"],
    ],
    shard: [[0, 10], [56, 0], [100, 6], [96, 64], [100, 100], [30, 94], [4, 100]],
    units: 6,
    capacity: 5,
    capacityLabel: "até 5 hóspedes",
    adultsOnly: false,
    area: { interior: 240, exterior: 120, exteriorLabel: "jardim" },
    extras: {
      bath: "Dois banhos, um por quarto",
      outside: "Jardim de oliveiras e pérgola",
      pool: "35 m², no jardim",
    },
    photos: [
      {
        img: "villa-family",
        room: "exterior",
        caption:
          "A vila vista do jardim: os dois volumes de cal, a pérgola com a mesa de jantar e o sofá entre eles, a piscina, a lavanda e a falésia ao fundo.",
      },
      {
        img: "villa-family-bedroom",
        room: "quarto",
        caption:
          "O segundo quarto: duas camas de solteiro de frente para a janela, a oliveira e o mar; à direita, a porta do banho próprio.",
      },
    ],
    features: [
      "Dois quartos, cada um com banho próprio",
      "Piscina de 35 m² no jardim",
      "Copa para o café e os lanches",
      "Sala debaixo da pérgola, entre os dois quartos",
      "Mesa de jantar ao ar livre",
      "Clube infantil para crianças de 4 a 12 anos",
    ],
    tech: [
      TECH.tv77,
      "Cenas de luz separadas para cada quarto",
      "Cortinas e blackout motorizados nos dois quartos",
      TECH.air,
      TECH.net,
      TECH.key,
    ],
    sequence: ["Entrada", "Sala", "Copa", "Quarto 1", "Quarto 2", "Jardim", "Piscina"],
    plan: [
      "Um quarto de cada lado da sala",
      "Cada quarto tem o seu banho, com vaso em cabine fechada",
      "Copa entre a sala e o jardim",
      "Todos os ambientes abrem para o jardim murado",
      "Piscina e jardim à vista da sala e da pérgola",
    ],
  },
  {
    code: "pavilhao-praia",
    slug: "pavilhao-da-praia",
    photo: "beach-pavilion",
    title: "Pavilhão da Praia",
    article: "o",
    kicker: "Na areia",
    summary:
      "As {units} únicas unidades do hotel na areia: do deck até a água são poucos passos, com uma piscina de pedra ao lado e a falésia atrás.",
    description:
      "São só {units} unidades, as únicas na areia. O Pavilhão da Praia é um volume baixo de cal no canto da enseada, com portas de vidro que abrem o quarto para um deck e, dali, para a praia. Ao lado, uma piscina com borda de pedra vulcânica e uma oliveira; atrás, um jardim murado e a falésia. Dentro, a mesma ordem das suítes, com mais espaço: foyer, closet, banho com banheira e a cama de frente para a água. Depois que o Beach Club fecha, a enseada fica em silêncio.",
    highlights: [
      "Acesso direto à areia da enseada",
      "Piscina privativa com borda de pedra",
      "Deck com espreguiçadeiras de frente para a água",
      "Jardim murado nos fundos",
      "Apenas {units} unidades",
    ],
    facts: [
      ["Área", "180 m² + jardim e deck"],
      ["Hóspedes", "2 adultos"],
      ["Cama", "king, de frente para a água"],
      ["Piscina", "privativa, ao lado do deck"],
    ],
    shard: [[8, 0], [100, 12], [92, 56], [100, 96], [44, 100], [0, 88], [6, 40]],
    units: 2,
    capacity: 2,
    capacityLabel: "2 adultos",
    adultsOnly: false,
    area: { interior: 180, exterior: null, exteriorLabel: "jardim e deck" },
    extras: {
      bath: "Banheira e chuveiro de teto",
      outside: "Deck na areia e jardim murado",
      pool: "Privativa, com borda de pedra",
    },
    photos: [
      {
        img: "beach-pavilion",
        room: "exterior",
        caption: "O pavilhão visto da água: o quarto aberto para o deck, a piscina com borda de pedra e a falésia atrás.",
      },
      {
        img: "beach-pavilion-interior",
        room: "quarto",
        caption: "Da cama: o vidro aberto inteiro para a areia e a água clara da enseada, com a cortina de linho de lado.",
      },
    ],
    features: [
      "Acesso direto à areia da enseada",
      "Piscina privativa com borda de pedra",
      "Deck com duas espreguiçadeiras",
      "Jardim murado nos fundos",
      "Banho com banheira e chuveiro de teto",
      "Serviço de praia no próprio deck",
    ],
    tech: [TECH.tv65, TECH.scenes, TECH.light, TECH.shades, TECH.air],
    sequence: ["Jardim", "Foyer", "Closet", "Banho", "Quarto", "Deck", "Areia"],
    plan: [
      "Entrada pelo jardim murado, nos fundos",
      "O foyer esconde a cama de quem abre a porta",
      "Banho com banheira e vaso em cabine fechada",
      "Cama de frente para a água",
      "O deck termina na areia da enseada",
      "Piscina ao lado do deck, protegida por um muro de pedra",
    ],
  },
  {
    code: "residencia-aegir",
    slug: "residencia-aegir",
    photo: "residence-aegir",
    title: "Residência Aegir",
    article: "a",
    kicker: "Ponta da falésia",
    summary:
      "Uma casa inteira na ponta da falésia: três suítes, cozinha de chef, uma piscina de 18 metros e um anfitrião só para a casa, a qualquer hora.",
    description:
      "A Residência Aegir é uma casa inteira, na ponta mais reservada da falésia. São três suítes, cada uma com banho e terraço próprios, uma sala grande e uma cozinha de chef com ilha de pedra vulcânica e entrada de serviço, para a equipe cozinhar sem atravessar a casa. No terraço, uma piscina de 18 metros corre na borda da falésia, com uma mesa longa debaixo da pérgola e um sofá de pedra do outro lado. Um anfitrião cuida só da residência, 24 horas, e organiza jantares, barco e spa.",
    highlights: [
      "Três suítes, cada uma com banho e terraço",
      "Piscina de 18 metros voltada para o poente",
      "Cozinha de chef com entrada de serviço",
      "Mesa longa debaixo da pérgola",
      "Anfitrião exclusivo, 24 horas",
    ],
    facts: [
      ["Área", "520 m² + terraços de 400 m²"],
      ["Hóspedes", "até 6"],
      ["Cama", "três king, uma em cada suíte"],
      ["Piscina", "18 m de comprimento"],
    ],
    shard: [[4, 0], [60, 6], [100, 0], [94, 58], [100, 100], [20, 96], [0, 60]],
    units: 2,
    capacity: 6,
    capacityLabel: "até 6 hóspedes",
    adultsOnly: false,
    area: { interior: 520, exterior: 400, exteriorLabel: "terraços" },
    extras: {
      bath: "Três banhos, um por suíte",
      outside: "Terraços com pérgola e mesa longa",
      pool: "18 m de comprimento",
    },
    photos: [
      {
        img: "residence-aegir",
        room: "piscina",
        caption:
          "O terraço ao pôr do sol: a piscina de 18 metros na borda da falésia, a mesa longa debaixo da pérgola e o sofá de pedra.",
      },
      {
        img: "residence-living",
        room: "sala",
        caption:
          "A sala e a cozinha de chef: a ilha de pedra vulcânica, a mesa de carvalho e o vidro aberto para a piscina e o mar.",
      },
    ],
    features: [
      "Três suítes, cada uma com banho e terraço",
      "Piscina de 18 metros",
      "Cozinha de chef com ilha de pedra e entrada de serviço",
      "Sala com mesa de jantar longa",
      "Pérgola com mesa longa ao ar livre",
      "Anfitrião exclusivo, 24 horas",
      "Chef na casa, sob reserva",
    ],
    tech: [
      TECH.tv77,
      TECH.cast,
      "Teclas de cena em cada suíte e um botão que desliga a casa inteira",
      TECH.shades,
      TECH.air,
      TECH.net,
    ],
    sequence: ["Entrada", "Sala", "Cozinha", "Suíte 1", "Suíte 2", "Suíte 3", "Terraço", "Piscina"],
    plan: [
      "Três suítes, cada uma com closet, banho e terraço próprios",
      "Sala e mesa de jantar voltadas para o poente",
      "Cozinha de chef com entrada de serviço separada",
      "A equipe circula sem atravessar a sala nem as suítes",
      "Piscina de 18 metros na borda da falésia",
      "Mesa longa debaixo da pérgola, ao lado da piscina",
    ],
  },
] as const satisfies readonly SuiteDetails[];

export type SuiteCode = (typeof SOURCE)[number]["code"];

/* Troca os {marcadores} dos textos pelos números da própria suíte. */
function withCounts<Code extends string>(suite: SuiteDetails & { code: Code }): SuiteDetails & { code: Code } {
  const counts = {
    units: numberWords(suite.units, true),
    unitsCount: suite.units,
    capacity: numberWords(suite.capacity, true),
    adapted: numberWords(ADAPTED_UNITS, true),
    Adapted: capitalize(numberWords(ADAPTED_UNITS, true)),
  };
  const fill = (text: string) => fillTemplate(text, counts);

  return {
    ...suite,
    summary: fill(suite.summary),
    description: fill(suite.description),
    highlights: suite.highlights.map(fill),
    facts: suite.facts.map(([label, value]) => [label, fill(value)] as const),
  };
}

export const SUITE_DETAILS = SOURCE.map(withCounts);

export function detailsFor(code: string): SuiteDetails | null {
  return SUITE_DETAILS.find((suite) => suite.code === code) ?? null;
}

export type SuiteViewPhoto = { src: string; room: string; caption: string };

export type SuiteView = AccommodationType & {
  details: SuiteDetails | null;
  /* A foto da API sempre primeiro; depois as outras dos detalhes. */
  photos: readonly SuiteViewPhoto[];
};

/* Junta o tipo da API com os detalhes do front. A API vence em tudo que ela traz. */
export function withDetails(type: AccommodationType): SuiteView {
  const details = detailsFor(type.code);
  const extra = (details?.photos ?? []).map(({ img, room, caption }) => ({ src: photoSrc(img), room, caption }));
  const main = extra.find(({ src }) => src === type.photoUrl) ?? {
    src: type.photoUrl,
    room: "",
    caption: type.description,
  };

  return { ...type, details, photos: [main, ...extra.filter((photo) => photo !== main)] };
}
