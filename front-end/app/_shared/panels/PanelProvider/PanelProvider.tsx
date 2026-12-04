"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AccountView } from "../account-panel/account-utils/account-views";

export type Layer = "menu" | "settings" | "account";
type GuestAccountView = Exclude<AccountView, "signedIn">;

type PanelContextValue = {
  layer: Layer | null;
  requestedAccountView: GuestAccountView | null;
  open: (layer: Layer) => void;
  openAccountView: (view: GuestAccountView) => void;
  consumeAccountView: () => void;
  close: () => void;
  toggle: (layer: Layer) => void;
};

const PanelContext = createContext<PanelContextValue | null>(null);

export default function PanelProvider({ children }: { children: ReactNode }) {
  const [layer, setLayer] = useState<Layer | null>(null);
  const [requestedAccountView, setRequestedAccountView] =
    useState<GuestAccountView | null>(null);

  useEffect(() => {
    if (!layer) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [layer]);

  const open = useCallback((next: Layer) => setLayer(next), []);

  const openAccountView = useCallback((view: GuestAccountView) => {
    setRequestedAccountView(view);
    setLayer("account");
  }, []);

  const consumeAccountView = useCallback(
    () => setRequestedAccountView(null),
    [],
  );

  const close = useCallback(() => setLayer(null), []);

  const toggle = useCallback(
    (next: Layer) =>
      setLayer((current) => (current === next ? null : next)),
    [],
  );

  const value = useMemo(
    () => ({
      layer,
      requestedAccountView,
      open,
      openAccountView,
      consumeAccountView,
      close,
      toggle,
    }),
    [
      layer,
      requestedAccountView,
      open,
      openAccountView,
      consumeAccountView,
      close,
      toggle,
    ],
  );

  return (
    <PanelContext.Provider value={value}>
      {children}
    </PanelContext.Provider>
  );
}

export function usePanels() {
  const context = useContext(PanelContext);
  if (!context) {
    throw new Error("usePanels precisa estar dentro do PanelProvider");
  }
  return context;
}
