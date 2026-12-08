"use client";

import { formatPrice } from "@/app/_shared/lib/data/places";
import { PIX_TEXT, type PixFlow } from "@/app/minhas-reservas/my-bookings-hooks/usePixFlow";
import styles from "./PixPanel.module.scss";

type PixPanelProps = {
  flow: PixFlow;
  /* Mostra o link do pagamento (a demonstração sem celular). A TV não tem como abrir. */
  withLink?: boolean;
  /* "Já paguei" só aparece quando a página sabe conferir. */
  canCheck?: boolean;
  /* O total. O bilhete já o mostra duas vezes (no alto e no canhoto) e não repete; o verso do postal da TV, sem os dados, mostra. */
  withTotal?: boolean;
};

const TEXT = {
  qr: "QR code do pagamento PIX",
  total: "Total",
  howTo: "Leia o QR code com o celular para confirmar o pagamento.",
  link: "Abrir o link do pagamento",
  newTab: "(abre em outra aba)",
} as const;

/*
 * O QR code do PIX com o que acompanha: o total (quando pedido), como pagar, o link (para
 * quem não tem o celular à mão) e "Já paguei". O QR fica sempre numa placa
 * clara, nos dois temas: um leitor de QR code precisa do contraste do
 * desenho original. O bilhete e o postal da TV usam este mesmo bloco; quem
 * anima a abertura é o dono dele.
 */
export default function PixPanel({ flow, withLink = true, canCheck = true, withTotal = true }: PixPanelProps) {
  const { payment } = flow;
  if (!payment) return null;

  return (
    <div className={styles.root}>
      <span className={styles.plate}>
        <img src={payment.qrCode} alt={TEXT.qr} decoding="async" />
      </span>

      <div className={styles.text}>
        {withTotal && (
          <>
            <p className={styles.label}>{TEXT.total}</p>
            <p className={styles.total} data-pix-total>
              {formatPrice(payment.total)}
            </p>
          </>
        )}
        <p className={styles.howTo}>{TEXT.howTo}</p>

        <div className={styles.actions}>
          {canCheck && (
            <button
              type="button"
              className={styles.paid}
              onClick={() => void flow.check()}
              aria-disabled={flow.checking || undefined}
            >
              {flow.checking ? PIX_TEXT.checking : PIX_TEXT.paid}
            </button>
          )}
          {withLink && (
            <a className={styles.link} href={payment.link} target="_blank" rel="noopener">
              {TEXT.link}
              {/* A aba nova não surpreende quem não a vê abrir: o leitor de tela ouve o aviso. */}
              {" "}
              <span className={styles.hidden}>{TEXT.newTab}</span>
            </a>
          )}
        </div>

        <p className={styles.note} role="status">
          {flow.note}
        </p>
      </div>
    </div>
  );
}
