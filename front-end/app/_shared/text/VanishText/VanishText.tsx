import type { CSSProperties, ElementType } from "react";
import styles from "./VanishText.module.scss";

/* Um pedaço da frase: texto comum, ou { accent } para o trecho em destaque (vira <em>). */
export type TextPart = string | { accent: string };

/* `as` troca a tag de fora (um <p>, se nada for dito). */
type VanishTextProps = {
  as?: ElementType;
  parts: readonly TextPart[];
  className?: string;
  id?: string;
  /*
   * A peça que entra e some: cada letra (o padrão) ou cada palavra. Num texto
   * longo, palavras são bem menos peças para animar a cada quadro.
   */
  split?: "letters" | "words";
};

/* Uma peça animada e a posição dela na frase inteira (a --i do CSS). */
type Unit = { text: string; index: number };

/* O texto de uma parte, com ou sem destaque. */
function partText(part: TextPart) {
  return typeof part === "string" ? part : part.accent;
}

/* Cada parte em palavras, e cada palavra em peças: as letras dela, ou ela inteira. */
function splitParts(parts: readonly TextPart[], split: "letters" | "words") {
  let index = 0;

  return parts.map((part) => ({
    accent: typeof part !== "string",
    words: partText(part)
      .split(" ")
      .map((word): Unit[] => {
        if (word.length === 0) return [];
        if (split === "words") return [{ text: word, index: index++ }];
        return Array.from(word).map((char) => ({ text: char, index: index++ }));
      }),
  }));
}

/*
 * Uma frase que entra e some peça por peça, guiada pelas variáveis --in e
 * --out do CSS, que quem a usa escreve. O leitor de tela lê a frase inteira;
 * as peças ficam escondidas dele.
 */
export default function VanishText({
  as: Tag = "p",
  parts,
  className = "",
  id,
  split = "letters",
}: VanishTextProps) {
  const label = parts.map(partText).join("");
  const groups = splitParts(parts, split);
  const total = groups.flatMap((group) => group.words.flat()).length;

  return (
    <Tag
      id={id}
      className={`${styles.root} ${className}`}
      data-vanish=""
      style={{ "--n": total } as CSSProperties}
    >
      {/* aria-label é proibido num <p>: a frase vai como texto escondido só da tela. */}
      <span className={styles.label}>{label}</span>
      {groups.map((group, groupIndex) => {
        const Wrapper = group.accent ? "em" : "span";

        return (
          <Wrapper key={groupIndex} aria-hidden="true">
            {group.words.map((word, wordIndex) => (
              <span key={wordIndex}>
                {/* Parte que começa com espaço (" de chegar ao mar.") gera uma palavra vazia: sem caixa para ela, o espaço some na quebra de linha como texto comum. */}
                {word.length > 0 && (
                  <span className={styles.word}>
                    {word.map(({ text, index }) => (
                      <span
                        key={index}
                        className={styles.char}
                        style={{ "--i": index } as CSSProperties}
                      >
                        {text}
                      </span>
                    ))}
                  </span>
                )}
                {wordIndex < group.words.length - 1 ? " " : ""}
              </span>
            ))}
          </Wrapper>
        );
      })}
    </Tag>
  );
}
