/*
 * Os números que o texto do site escreve por extenso ("seis lugares",
 * "duas unidades"). As contagens saem dos dados, nunca do texto: mudar um
 * dado muda a frase junto.
 */

/* De zero a dezenove: em português cada um tem nome próprio. */
const UNITS = [
  "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
  "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove",
];

/* As dezenas, pelo algarismo das dezenas. As casas 0 e 1 ficam vazias: abaixo de 20 vale UNITS. */
const TENS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];

/* De 0 a 99 por extenso; fora disso (ou com fração), os algarismos. */
export function numberWords(value: number, feminine = false): string {
  if (!Number.isInteger(value) || value < 0 || value > 99) return String(value);

  const unit = (n: number) => (feminine && n === 1 ? "uma" : feminine && n === 2 ? "duas" : UNITS[n]);
  if (value < 20) return unit(value);

  const rest = value % 10;
  return TENS[(value - rest) / 10] + (rest ? ` e ${unit(rest)}` : "");
}

/* A primeira letra em maiúscula, para um texto que abre a frase ("Quatro unidades"). */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* Troca {chave} pelo valor: fillTemplate("{n} noites", { n: 4 }) → "4 noites". Chave sem valor fica como está. */
export function fillTemplate(text: string, values: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

/*
 * "1 noite", "6 noites", "2 canceladas": a contagem com o substantivo, no
 * singular só para 1. Um lugar só para as telas não escreverem a regra cada
 * uma do seu jeito.
 */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
