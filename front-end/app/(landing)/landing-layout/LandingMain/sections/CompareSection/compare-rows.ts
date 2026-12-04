import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import type { SuiteDetails } from "@/app/_shared/lib/data/suite-details";

export const YES = "✓";
export const NO = "—";

/*
 * Um tipo como a comparação lê: o da API mais os detalhes do front
 * (withDetails). Um código sem detalhes chega com details: null.
 */
export type ComparedType = AccommodationType & { details: SuiteDetails | null };

/*
 * Uma linha da comparação. `values` tem um valor por tipo de acomodação, na
 * ordem da lista. `kind` diz como desenhar: "check" é ✓ ou —, e "shared" é
 * o mesmo valor em todos.
 */
export type CompareRow = {
  label: string;
  values: readonly string[];
  kind: "text" | "check" | "shared";
};

/* Uma linha que só o front sabe (suite-details.ts). */
type DetailRow = { label: string; pick: (details: SuiteDetails) => string | undefined };

/* O valor de um fato da suíte pelo rótulo ("Área", "Cama"). */
function fact(details: SuiteDetails, label: string): string | undefined {
  return details.facts.find(([name]) => name === label)?.[1];
}

const AREA: DetailRow = { label: "Área", pick: (details) => fact(details, "Área") };
const BED: DetailRow = { label: "Cama", pick: (details) => fact(details, "Cama") };
const POOL: DetailRow = { label: "Piscina", pick: (details) => details.extras.pool };
const OUTSIDE: DetailRow = { label: "Lá fora", pick: (details) => details.extras.outside };

/*
 * Linha opcional: aparece quando pelo menos um tipo tem o valor; quem não
 * tem mostra —. Um catálogo só com códigos sem detalhes não ganha a linha.
 */
function detailRow({ label, pick }: DetailRow, types: readonly ComparedType[]): CompareRow | null {
  const values = types.map((type) => (type.details && pick(type.details)) || NO);
  return values.some((value) => value !== NO) ? { label, kind: "text", values } : null;
}

/*
 * As linhas, para qualquer número de tipos: área, hóspedes, cama, piscina e
 * lá fora (as do cartão do protótipo; só hóspedes é obrigatória, porque vem
 * da API), depois as amenidades que todos têm ("Em todas") e uma linha por
 * amenidade restante, em ordem de nome. As amenidades se comparam pelo
 * código e aparecem pelo nome. A diária fica fora: o cartão a mostra no pé.
 */
export function compareRows(types: readonly ComparedType[]): CompareRow[] {
  const owned = types.map((type) => new Set(type.amenities.map(({ code }) => code)));
  const names = new Map<string, string>();
  types.forEach((type) => type.amenities.forEach(({ code, name }) => names.set(code, name)));

  const amenities = [...names].sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"));
  const inAll = (code: string) => owned.every((codes) => codes.has(code));
  const shared = amenities.filter(([code]) => inAll(code)).map(([, name]) => name);
  const rest = amenities.filter(([code]) => !inAll(code));

  const guests: CompareRow = { label: "Hóspedes", kind: "text", values: types.map((type) => `Até ${type.capacity}`) };
  const facts = [
    detailRow(AREA, types),
    guests,
    detailRow(BED, types),
    detailRow(POOL, types),
    detailRow(OUTSIDE, types),
  ].filter((row): row is CompareRow => row !== null);

  return [
    ...facts,
    {
      label: "Em todas",
      kind: "shared",
      values: types.map(() => (shared.length > 0 ? shared.join(", ") : NO)),
    },
    ...rest.map(([code, name]): CompareRow => ({
      label: name,
      kind: "check",
      values: owned.map((codes) => (codes.has(code) ? YES : NO)),
    })),
  ];
}
