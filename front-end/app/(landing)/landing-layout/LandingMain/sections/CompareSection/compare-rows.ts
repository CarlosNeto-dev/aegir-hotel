import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { formatPrice } from "@/app/_shared/lib/data/places";

export const YES = "✓";
export const NO = "—";

/*
 * Uma linha da comparação. `values` tem um valor por tipo de acomodação, na
 * ordem da lista. `kind` diz como desenhar: "rate" é a diária em destaque,
 * "check" é ✓ ou —, e "shared" é o mesmo valor em todos (uma célula só).
 */
export type CompareRow = {
  label: string;
  values: readonly string[];
  kind: "text" | "rate" | "check" | "shared";
};

/*
 * As linhas, para qualquer número de tipos: hóspedes, diária, as amenidades
 * que todos têm ("Em todas") e uma linha por amenidade restante, em ordem de
 * nome. As amenidades se comparam pelo código e aparecem pelo nome.
 */
export function compareRows(types: readonly AccommodationType[]): CompareRow[] {
  const owned = types.map((type) => new Set(type.amenities.map(({ code }) => code)));
  const names = new Map<string, string>();
  types.forEach((type) => type.amenities.forEach(({ code, name }) => names.set(code, name)));

  const amenities = [...names].sort(([, a], [, b]) => a.localeCompare(b, "pt-BR"));
  const inAll = (code: string) => owned.every((codes) => codes.has(code));
  const shared = amenities.filter(([code]) => inAll(code)).map(([, name]) => name);
  const rest = amenities.filter(([code]) => !inAll(code));

  return [
    { label: "Hóspedes", kind: "text", values: types.map((type) => `Até ${type.capacity}`) },
    { label: "Diária", kind: "rate", values: types.map((type) => formatPrice(type.nightlyRate)) },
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
