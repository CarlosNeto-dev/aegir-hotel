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

/* Os painéis laterais. Um só fica aberto por vez: abrir outro troca o atual. */
export type Layer = "menu" | "settings" | "account";

/*
 * As telas da conta que outra parte do site pode pedir (Entrar, Esqueci a
 * senha...). A de quem está logado fica de fora: não se pede.
 */
type GuestAccountView = Exclude<AccountView, "signedIn">;

/*
 * requestedAccountView é um pedido: o painel da conta abre nessa tela e
 * apaga o pedido com consumeAccountView.
 */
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

/*
 * Guarda qual painel lateral está aberto (menu, Ajustes ou conta) e trava a
 * rolagem do <html> enquanto algum estiver aberto.
 */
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

/* Os painéis abertos e as ações deles. Fora do PanelProvider, é erro de montagem. */
export function usePanels() {
  const context = useContext(PanelContext);
  if (!context) {
    throw new Error("usePanels precisa estar dentro do PanelProvider");
  }
  return context;
}
