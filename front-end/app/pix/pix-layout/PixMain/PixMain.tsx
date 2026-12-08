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
 * A página do link do PIX, a que o QR code abre no celular. Não pede login:
 * o token do link é a credencial, e quem paga pode estar em outro aparelho
 * (por isso não há useAuth aqui). Nada acontece sem o clique: abrir o link
 * não confirma sozinho, para uma prévia do link numa conversa não pagar por
 * engano. `inFlight` barra o segundo clique que chega antes de o React
 * desenhar o botão ocupado. Ao mudar de tela, o foco vai para a frase, para
 * o leitor de tela lê-la.
 */
export default function PixMain({ token }: PixMainProps) {
  const [view, setView] = useState<ViewState>(() =>
    token ? { step: "ask", error: null } : { step: "final", error: TEXT.invalid },
  );
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const firstView = useRef(view);

  useEffect(() => {
    if (view === firstView.current) return;
    feedbackRef.current?.focus();
  }, [view]);

  async function handleConfirm(): Promise<void> {
    if (inFlight.current) return;

    inFlight.current = true;
    setBusy(true);
    try {
      const result = await confirmPixPayment(token);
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

            {view.error && (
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
