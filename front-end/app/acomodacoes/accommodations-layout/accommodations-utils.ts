import { codeFromAddress } from "@/app/_shared/lib/pages";
import type { Fact } from "@/app/_shared/lib/data/places";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";

/* O texto do destaque de uma suíte: o que sai dos detalhes do front, ou só a API. */
export type FeatureText = {
  kicker: string | null;
  summary: string;
  facts: readonly Fact[];
};

/*
 * A próxima suíte para cada lado. Para nas pontas, sem dar a volta: com
 * seis fotos lado a lado, voltar da última para a primeira pareceria um
 * salto, e a seta apagada já diz que a lista acabou.
 */
export function stepIndex(index: number, delta: -1 | 1, total: number): number {
  return Math.min(Math.max(index + delta, 0), total - 1);
}

/*
 * A suíte que o endereço pede (/acomodacoes#villa-enseada). Volta 0 sem
 * hash ou com um código que o catálogo não tem: um link velho abre a
 * página normalmente, na primeira suíte.
 */
export function indexFromHash(hash: string, codes: readonly string[]): number {
  const at = codes.indexOf(codeFromAddress(hash.replace(/^#/, "")));
  return Math.max(at, 0);
}

/*
 * Os fatos ficam sem "Hóspedes": a capacidade não aparece nesta página
 * (design). Um tipo sem detalhes mostra só a descrição da API, nunca um
 * texto inventado.
 */
export function featureText(view: SuiteView): FeatureText {
  if (!view.details) return { kicker: null, summary: view.description, facts: [] };
  const { kicker, summary, facts } = view.details;
  return { kicker, summary, facts };
}
