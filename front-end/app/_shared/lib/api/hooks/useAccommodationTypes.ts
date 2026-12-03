"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAccommodationTypes,
  type AccommodationType,
} from "../endpoints/accommodations";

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

/*
 * O catálogo buscado no navegador, ao montar. É um hook próprio sobre o
 * client (sem React Query): sem dependência nova, ao custo de cada tela que
 * o usa fazer a sua requisição. retry() repete a busca mudando "attempt",
 * que é a dependência do efeito.
 */
export function useAccommodationTypes(): AccommodationTypesResult {
  const [state, setState] = useState<CatalogState>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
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
  }, [attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...state, retry };
}
