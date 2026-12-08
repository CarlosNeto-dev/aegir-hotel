import { client } from "@/app/_shared/lib/api/core/client";
import type { components } from "@/app/_shared/lib/api/core/schema";

type ApiAccommodationType = components["schemas"]["TipoAcomodacao"];

/* Uma amenidade como a tela usa: o código compara, o nome aparece. */
export type Amenity = { code: string; name: string };

/*
 * O tipo de acomodação no formato da tela (nomes em inglês, diária como
 * número). A página Acomodações e a landing leem só este formato,
 * nunca o da API.
 */
export type AccommodationType = {
  id: string;
  code: string;
  name: string;
  description: string;
  capacity: number;
  nightlyRate: number;
  photoUrl: string;
  amenities: Amenity[];
};

/*
 * A fronteira com a API. A diária chega como string decimal ("1280.00")
 * para não perder centavos no JSON; a tela precisa de número para formatar
 * e para somar a estimativa da reserva.
 */
export function toAccommodationType(api: ApiAccommodationType): AccommodationType {
  return {
    id: api.id,
    code: api.codigo,
    name: api.nome,
    description: api.descricao,
    capacity: api.capacidade,
    nightlyRate: Number(api.diaria_catalogo),
    photoUrl: api.foto_url,
    amenities: api.amenidades.map((amenity) => ({
      code: amenity.codigo,
      name: amenity.nome,
    })),
  };
}

/*
 * O catálogo, na ordem da API. Qualquer resposta sem dados vira erro, para o
 * hook mostrar "Tentar novamente" em vez de uma lista vazia enganosa.
 */
export async function fetchAccommodationTypes(): Promise<AccommodationType[]> {
  const { data, response } = await client.GET("/api/catalogo/tipos-acomodacao");
  if (!data) throw new Error(`O catálogo respondeu ${response.status}.`);
  return data.map(toAccommodationType);
}
