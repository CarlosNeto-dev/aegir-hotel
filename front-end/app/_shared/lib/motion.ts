/*
 * A velocidade dos Ajustes vira um multiplicador de duração e de rolagem:
 * "slow" estica tudo, "fast" encolhe.
 */
const PACE = { slow: 1.4, normal: 1, fast: 0.65 } as const;

/*
 * A régua única das cenas presas: quanto se rola por passo, em telas. Um
 * passo é uma mudança principal na tela (um lugar da Abertura, um giro das
 * Suítes, um ponto da Ilha). Cada cena só diz quantos passos tem; assim a
 * velocidade dos Ajustes muda todas juntas. Algumas pesam o passo: um lugar
 * da Abertura vale 1,5 (mais calma), um cartão do Comparar 0,5.
 */
const STEP_SCREENS = 1.8;

/* No celular a tela é baixa e o polegar rola pouco: o passo encolhe 20%. */
const COMPACT_SCREEN = 720;
const COMPACT_STEP = 0.8;

/* A pessoa pediu ao sistema menos movimento? Aí as animações se reduzem. */
export function prefersLessMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* O multiplicador de uma velocidade, para quem já tem a escolha em mãos. */
export function scrollPace(speed: keyof typeof PACE): (typeof PACE)[keyof typeof PACE] {
  return PACE[speed];
}

/*
 * O multiplicador da velocidade salva, lido do data-speed do <html>, para
 * quem não tem os Ajustes em mãos. Sem marca, ou com um valor desconhecido,
 * vale o `fallback`.
 */
export function savedPace(fallback: number): number {
  const speed = document.documentElement.dataset.speed;
  return speed && speed in PACE ? PACE[speed as keyof typeof PACE] : fallback;
}

/* A rolagem de uma cena de `steps` passos, em px, já na velocidade salva nos Ajustes. */
export function sceneRun(steps: number): number {
  const compact = window.innerWidth <= COMPACT_SCREEN ? COMPACT_STEP : 1;
  return Math.round(window.innerHeight * STEP_SCREENS * compact * steps * savedPace(1));
}
