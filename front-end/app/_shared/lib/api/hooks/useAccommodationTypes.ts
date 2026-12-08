"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAccommodationTypes,
  type AccommodationType,
} from "@/app/_shared/lib/api/endpoints/accommodations";

/*
 * Os três estados que a tela desenha: carregando, erro ou dados (a lista
 * pode vir vazia, e isso não é erro).
 */
type CatalogState = {
  data: AccommodationType[] | null;
  error: boolean;
  loading: boolean;
};

export type AccommodationTypesResult = CatalogState & { retry: () => void };

const LOADING: CatalogState = { data: null, error: false, loading: true };

/* Desligado (uma rota que não usa o catálogo): nada a carregar, nada a mostrar. */
const IDLE: CatalogState = { data: null, error: false, loading: false };

/*
 * O catálogo buscado no navegador, ao montar. É um hook próprio sobre o
 * client (sem React Query): sem dependência nova, ao custo de cada tela que
 * o usa fazer a sua requisição (por isso as telas leem o CatalogProvider,
 * uma busca para a página e o header). retry() repete a busca mudando
 * "attempt", que é a dependência do efeito. enabled = false não busca: o
 * provider do layout raiz só liga nas rotas da reserva, sem mudar a árvore.
 */
export function useAccommodationTypes(enabled = true): AccommodationTypesResult {
  const [state, setState] = useState<CatalogState>(() => (enabled ? LOADING : IDLE));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState(IDLE);
      return;
    }

    let active = true;
    setState(LOADING);

    fetchAccommodationTypes()
      .then((data) => {
        if (active) setState({ data, error: false, loading: false });
      })
      .catch(() => {
        if (active) setState({ data: null, error: true, loading: false });
      });

    return () => {
      active = false;
    };
  }, [attempt, enabled]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...state, retry };
}
