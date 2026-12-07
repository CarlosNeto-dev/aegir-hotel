import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import type { SuiteDetails } from "@/app/_shared/lib/data/suite-details";

/*
 * Um tipo como a comparação lê: o da API mais os detalhes do front
 * (withDetails). Um código sem detalhes chega com details: null.
 */
export type ComparedType = AccommodationType & { details: SuiteDetails | null };

/* Uma linha da comparação: `values` tem um valor por tipo, na ordem da lista. */
export type CompareRow = {
  label: string;
  values: readonly string[];
};

/* Uma linha que só o front sabe (suite-details.ts). */
type DetailRow = { label: string; pick: (details: SuiteDetails) => string | undefined };

/* O valor de quem não tem o dado da linha. */
export const NO = "—";

/* O rótulo da linha das amenidades que nem todo tipo tem. */
export const EXTRAS = "Só nesta";

/* As linhas opcionais, tiradas dos detalhes do front. */
const AREA: DetailRow = { label: "Área", pick: (details) => fact(details, "Área") };

const BED: DetailRow = { label: "Cama", pick: (details) => fact(details, "Cama") };

const POOL: DetailRow = { label: "Piscina", pick: (details) => details.extras.pool };

const OUTSIDE: DetailRow = { label: "Lá fora", pick: (details) => details.extras.outside };

/* O valor de um fato da suíte pelo rótulo ("Área", "Cama"). */
function fact(details: SuiteDetails, label: string): string | undefined {
  return details.facts.find(([name]) => name === label)?.[1];
}

/*
 * Linha opcional: aparece quando pelo menos um tipo tem o valor; quem não
 * tem mostra —. Um catálogo só com códigos sem detalhes não ganha a linha.
 */
function detailRow({ label, pick }: DetailRow, types: readonly ComparedType[]): CompareRow | null {
  const values = types.map((type) => (type.details && pick(type.details)) || NO);
  return values.some((value) => value !== NO) ? { label, values } : null;
}

/*
 * As linhas, para qualquer número de tipos: área, hóspedes, cama, piscina e
 * lá fora (as cinco do cartão do protótipo; só hóspedes é obrigatória,
 * porque vem da API) e, por último, "Só nesta": as amenidades que o tipo tem
 * e algum outro não tem, por nome. O que todos têm não compara nada (fica no
 * visualizador da suíte). Uma linha só, para o cartão caber na tela e a cena
 * presa funcionar. A diária fica fora: o cartão a mostra no pé.
 */
export function compareRows(types: readonly ComparedType[]): CompareRow[] {
  const owned = types.map((type) => new Set(type.amenities.map(({ code }) => code)));
  const inAll = (code: string) => owned.every((codes) => codes.has(code));
  const extras = types.map((type) =>
    type.amenities
      .filter(({ code }) => !inAll(code))
      .map(({ name }) => name)
      .sort((a, b) => a.localeCompare(b, "pt-BR")),
  );

  const guests = { label: "Hóspedes", values: types.map((type) => `Até ${type.capacity}`) };
  const facts = [
    detailRow(AREA, types),
    guests,
    detailRow(BED, types),
    detailRow(POOL, types),
    detailRow(OUTSIDE, types),
  ].filter((row): row is CompareRow => row !== null);

  const extraRow = {
    label: EXTRAS,
    values: extras.map((names) => (names.length > 0 ? names.join(", ") : NO)),
  };
  return extras.some((names) => names.length > 0) ? [...facts, extraRow] : facts;
}
