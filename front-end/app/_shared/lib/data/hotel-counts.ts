import type { AccommodationType } from "../api/endpoints/accommodations";
import { detailsFor } from "./suite-details";

/* Cerca de três pessoas da equipe para cada chave. */
export const STAFF_PER_KEY = 3;

/* Os números do hotel que o texto do site escreve. */
export type HotelCounts = {
  /* Chaves: a soma das unidades de todos os tipos. */
  keys: number;
  categories: number;
  staff: number;
  maxGuests: number;
};

/*
 * As contagens do hotel a partir do catálogo da API. Só existem quando cada
 * tipo tem detalhes no front (as unidades moram em suite-details.ts). Sem
 * catálogo, com ele vazio ou com um código sem detalhes, a resposta é null, e
 * o texto usa uma frase sem número: o site nunca mostra uma contagem errada.
 */
export function hotelCounts(types: readonly AccommodationType[] | null | undefined): HotelCounts | null {
  if (!types || types.length === 0) return null;

  const details = types.map((type) => detailsFor(type.code));
  if (details.some((suite) => suite === null)) return null;

  const keys = details.reduce((total, suite) => total + (suite?.units ?? 0), 0);

  return {
    keys,
    categories: types.length,
    staff: keys * STAFF_PER_KEY,
    maxGuests: Math.max(...types.map((type) => type.capacity)),
  };
}
