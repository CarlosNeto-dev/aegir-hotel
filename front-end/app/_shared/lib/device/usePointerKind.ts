"use client";

import { useSyncExternalStore } from "react";
import {
  getPointerKind,
  getServerPointerKind,
  subscribePointerKind,
  type PointerKind,
} from "./pointer-kind";

/*
 * Devolve o tipo de entrada atual ("mouse", "touch" ou "remote"), lido da
 * store de pointer-kind.ts. O useSyncExternalStore é o jeito do React ler um
 * valor que mora fora dele: no servidor e na hidratação usa "mouse", depois
 * troca pelo palpite do navegador e redesenha quando o tipo muda.
 */
export function usePointerKind(): PointerKind {
  return useSyncExternalStore(
    subscribePointerKind,
    getPointerKind,
    getServerPointerKind,
  );
}
