import type { TextPart } from "@/app/_shared/text/VanishText/VanishText";

/* Uma pessoa da equipe. Sem perfil no GitHub (null), o rodapé não mostra o link. */
export type Member = {
  name: string;
  role: string;
  github: string | null;
};

/* A frase do fechamento: o rótulo pequeno e o texto em partes do VanishText. */
export type ClosingMessage = { kicker: string; parts: readonly TextPart[] };

/* Quem fez o Aegir, na ordem em que aparece no rodapé. */
export const TEAM: readonly Member[] = [
  { name: "Carlos Neto", role: "Líder · front-end e 3D", github: "CarlosNeto-dev" },
  { name: "Vinícius Gonçalves", role: "Back-end", github: "vinicius507" },
  { name: "Pedro Brunet", role: "Back-end", github: "pedrobrunet" },
  { name: "Jacques Nethow", role: "Back-end", github: "JacquesNethow" },
];

/* A frase que a cena dos fragmentos mostra antes de eles pousarem. */
export const CLOSING_MESSAGE: ClosingMessage = {
  kicker: "Fim do percurso",
  parts: ["O mar está ", { accent: "no nosso DNA." }],
};
