export function prefersLessMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const PACE = { slow: 1.4, normal: 1, fast: 0.65 } as const;

export function scrollPace(speed: keyof typeof PACE) {
  return PACE[speed];
}

export function savedPace(fallback: number) {
  const speed = document.documentElement.dataset.speed;
  return speed && speed in PACE ? PACE[speed as keyof typeof PACE] : fallback;
}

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

/* A rolagem de uma cena de `steps` passos, em px, já na velocidade salva nos Ajustes. */
export function sceneRun(steps: number): number {
  const compact = window.innerWidth <= COMPACT_SCREEN ? COMPACT_STEP : 1;
  return Math.round(window.innerHeight * STEP_SCREENS * compact * steps * savedPace(1));
}
