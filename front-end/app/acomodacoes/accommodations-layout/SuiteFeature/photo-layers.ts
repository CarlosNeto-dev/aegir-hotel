/*
 * Uma camada da foto grande, com o recorte da sua suíte (para o formato
 * Fragmentos). "fresh" é a que está entrando por cima.
 */
export type PhotoLayer = { id: number; src: string; shard: string; fresh: boolean };

/*
 * As camadas na tela e o destino guardado: uma troca de foto por vez, e os
 * cliques no meio dela só guardam o último destino. O destino é estado (e não
 * um ref) porque decide o que aparece; assim as regras ficam puras e testáveis.
 */
export type PhotoLayersState = { layers: PhotoLayer[]; pending: PhotoLayer | null };

/* "decoded": a foto pedida já pode ser desenhada. "settled": a de cima terminou de assentar. */
export type PhotoLayersAction = { type: "decoded"; layer: PhotoLayer } | { type: "settled"; id: number };

/* A foto pedida chegou: entra por cima, ou espera a troca atual acabar. */
function decoded(state: PhotoLayersState, layer: PhotoLayer): PhotoLayersState {
  const top = state.layers[state.layers.length - 1];
  if (top.src === layer.src) return state.pending ? { ...state, pending: null } : state;
  if (top.fresh) return { ...state, pending: layer };
  return { layers: [...state.layers, layer], pending: null };
}

/* A de cima assentou: as de baixo já não aparecem, e o destino guardado entra. */
function settled(state: PhotoLayersState, id: number): PhotoLayersState {
  const at = state.layers.findIndex((layer) => layer.id === id);
  if (at === -1) return state;
  const layers = state.layers.slice(at).map((layer) => (layer.id === id ? { ...layer, fresh: false } : layer));
  const top = layers[layers.length - 1];
  const { pending } = state;
  return { layers: pending && pending.src !== top.src ? [...layers, pending] : layers, pending: null };
}

/* O reducer do useReducer do SuiteFeature: cada ação vai para a sua regra. */
export function photoLayers(state: PhotoLayersState, action: PhotoLayersAction): PhotoLayersState {
  return action.type === "decoded" ? decoded(state, action.layer) : settled(state, action.id);
}
