/* As duas linhas da comparação que não estão nos fatos da suíte. */
export type SuiteExtras = { bath: string; outside: string };

/*
 * Os extras de cada suíte, pela id em places.ts. Uma suíte nova precisa de
 * uma entrada aqui: o compare-extras.test.ts falha se faltar alguma.
 */
export const SUITE_EXTRAS: Readonly<Record<string, SuiteExtras>> = {
  dune: { bath: "Chuveiro", outside: "Varanda com 2 cadeiras" },
  tide: { bath: "Sim, de imersão", outside: "Varanda com cama de dossel" },
  terrace: {
    bath: "Sim, e piscina no terraço",
    outside: "Terraço com piscina e pérgola",
  },
};

/* Quando a entrada falta, a linha mostra este traço. */
export const MISSING = "—";

/*
 * Os extras de uma suíte. Se a entrada faltar, devolve traços em vez de
 * lançar erro: o LABELS do CompareSection é calculado ao importar o módulo,
 * e um TypeError ali derrubaria a landing inteira, e não só a seção.
 */
export function extrasFor(id: string): SuiteExtras {
  return SUITE_EXTRAS[id] ?? { bath: MISSING, outside: MISSING };
}
