"use client";

import { useEffect, useRef, useState } from "react";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { confirmPixPayment } from "@/app/_shared/lib/api/endpoints/payments";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { PAGES } from "@/app/_shared/lib/pages";
import { shortRange } from "@/app/_shared/panels/account-panel/account-utils/next-stay";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import styles from "./PixMain.module.scss";

type PixMainProps = {
  /* O token do link (vazio quando o endereço não trouxe um). */
  token: string;
};

/*
 * O que o cartão mostra: o pedido de confirmação, a reserva confirmada ou um
 * erro. `final` é o erro que não adianta tentar de novo (link inválido,
 * reserva que não está mais pendente): sem botão, porque ele não faria nada.
 */
type ViewState =
  | { step: "checking" }
  | { step: "ask"; error: string | null }
  | { step: "done"; booking: Booking }
  | { step: "final"; error: string };

const TEXT = {
  eyebrow: "Aegir · Milos",
  title: "Pagamento PIX",
  intro: "Confirme o pagamento para garantir a sua reserva.",
  confirm: "Confirmar pagamento",
  confirming: "Confirmando…",
  done: "Pagamento confirmado.",
  myBookings: "Ver minhas reservas",
  invalid: "Link de pagamento inválido.",
} as const;

/*
 * Onde o token fica depois de sair do endereço. sessionStorage vale só para
 * esta aba e some quando ela fecha: um F5 ou o voltar do histórico chegam
 * aqui sem ?token= e ainda conseguem pagar, sem o token ir parar em outra aba
 * nem sobreviver à aba. O navegador pode bloquear o storage (modo privado,
 * cookies desligados): aí ele só não guarda, e o reload volta a dizer que o
 * link é inválido, como seria sem ele.
 */
const TOKEN_KEY = "aegir:pix-token";

function storeToken(token: string): void {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* Sem storage: o token vive só nas props. */
  }
}

function storedToken(): string {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

/*
 * A página do link do PIX, a que o QR code abre no celular. Não pede login:
 * o token do link é a credencial, e quem paga pode estar em outro aparelho
 * (por isso não há useAuth aqui). Nada acontece sem o clique: abrir o link
 * não confirma sozinho, para uma prévia do link numa conversa não pagar por
 * engano. `inFlight` barra o segundo clique que chega antes de o React
 * desenhar o botão ocupado. Ao mudar de tela, o foco vai para a frase, para
 * o leitor de tela lê-la.
 */
export default function PixMain({ token }: PixMainProps) {
  /*
   * Sem token nas props, a resposta depende do sessionStorage, que o servidor
   * não vê: o primeiro desenho fica em "checking" (o mesmo no servidor e no
   * cliente, sem erro de hidratação) até o efeito abaixo decidir.
   */
  const [view, setView] = useState<ViewState>(() =>
    token ? { step: "ask", error: null } : { step: "checking" },
  );
  const [activeToken, setActiveToken] = useState(token);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const firstView = useRef(view);

  /*
   * O token já chegou pelas props (o servidor leu o ?token=). Fora do
   * endereço, ele não fica no histórico, numa captura de tela nem num link
   * copiado da barra. Os outros parâmetros, o #hash e o state ficam. Antes de
   * sair do endereço, ele vai para o sessionStorage, para um reload não
   * transformar o link num link inválido. Um link novo na mesma aba
   * substitui o guardado.
   */
  useEffect(() => {
    if (token) {
      storeToken(token);
      setActiveToken(token);
    } else {
      const saved = storedToken();
      const next: ViewState = saved ? { step: "ask", error: null } : { step: "final", error: TEXT.invalid };
      /* A tela de abertura não é uma mudança: o foco fica onde está. */
      firstView.current = next;
      setActiveToken(saved);
      setView(next);
    }

    const url = new URL(window.location.href);
    if (!url.searchParams.has("token")) return;
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [token]);

  useEffect(() => {
    if (view === firstView.current) return;
    feedbackRef.current?.focus();
  }, [view]);

  async function handleConfirm(): Promise<void> {
    if (inFlight.current) return;

    inFlight.current = true;
    setBusy(true);
    try {
      const result = await confirmPixPayment(activeToken);
      if (result.ok) setView({ step: "done", booking: result.booking });
      else if (result.reason === "failed") setView({ step: "ask", error: result.message });
      else setView({ step: "final", error: result.message });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main id="conteudo" className={styles.root}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>{TEXT.eyebrow}</p>
        <h1 className={styles.title}>{TEXT.title}</h1>

        {view.step === "done" ? (
          <>
            <p ref={feedbackRef} className={styles.done} tabIndex={-1}>
              {TEXT.done}
            </p>
            <div className={styles.booking}>
              <p className={styles.name}>{view.booking.accommodation.name}</p>
              <p className={styles.stay}>
                {`${shortRange(view.booking.checkIn, view.booking.checkOut)} · ${formatPrice(view.booking.total)}`}
              </p>
            </div>
            <CurtainLink className={styles.primary} href={PAGES.myBookings}>
              {TEXT.myBookings}
            </CurtainLink>
          </>
        ) : (
          <>
            {view.step === "ask" && <p className={styles.message}>{TEXT.intro}</p>}

            {view.step !== "checking" && view.error && (
              <p ref={feedbackRef} className={styles.error} role="alert" tabIndex={-1}>
                {view.error}
              </p>
            )}

            {view.step === "ask" && (
              <button
                type="button"
                className={styles.primary}
                onClick={handleConfirm}
                aria-disabled={busy || undefined}
              >
                {busy ? TEXT.confirming : TEXT.confirm}
              </button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
