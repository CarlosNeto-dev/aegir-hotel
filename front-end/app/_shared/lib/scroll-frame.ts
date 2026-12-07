/*
 * Uma escuta só de scroll e resize para a página inteira: cada parte que
 * reage à rolagem se inscreve aqui, e todas rodam juntas uma vez por quadro
 * (requestAnimationFrame), em vez de cada uma ler o layout a cada evento.
 */

type FrameListener = () => void;

const listeners = new Set<FrameListener>();
let frame = 0;

/* Roda todos os inscritos e libera o próximo quadro. */
function flush(): void {
  frame = 0;
  listeners.forEach((listener) => listener());
}

/* Pede um quadro, se ainda não há um pedido: vários eventos viram um só. */
function schedule(): void {
  if (!frame) frame = requestAnimationFrame(flush);
}

/*
 * Inscreve `listener` e já roda uma vez, para a tela começar certa antes da
 * primeira rolagem. As escutas da janela só existem enquanto houver alguém
 * inscrito. Devolve a função que cancela a inscrição.
 */
export function onScrollFrame(listener: FrameListener): () => void {
  if (listeners.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }

  listeners.add(listener);
  schedule();

  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/* Prende `value` entre `min` e `max` (de 0 a 1, se nada for dito). */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/* Quanto `value` andou de `start` até `end`, de 0 a 1. */
export function range(value: number, start: number, end: number): number {
  return clamp((value - start) / (end - start));
}

/* Suaviza um progresso de 0 a 1 (smoothstep): começa e termina devagar. */
export function ease(value: number): number {
  return value * value * (3 - 2 * value);
}

/* O ponto entre `from` e `to` na fração `amount`. */
export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
