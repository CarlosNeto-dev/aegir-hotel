import type { Shard } from "@/app/_shared/lib/data/places";

/*
 * As formas de recorte das fotos do catálogo. O catálogo não traz forma, e o
 * número de tipos vem da API, então cada foto pega uma forma em rodízio.
 */
const SHARDS: readonly Shard[] = [
  [[0, 4], [68, 0], [100, 30], [94, 100], [22, 95], [3, 62], [8, 30]],
  [[8, 0], [100, 10], [90, 62], [100, 100], [38, 93], [0, 80], [6, 30]],
  [[4, 10], [62, 0], [100, 18], [100, 86], [58, 100], [10, 96], [0, 50]],
];

/* A forma da foto na posição index: depois da última, o rodízio recomeça. */
export function shardFor(index: number): Shard {
  return SHARDS[index % SHARDS.length];
}
