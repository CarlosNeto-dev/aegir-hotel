import type { Metadata } from "next";
import ConfirmEmailMain from "@/app/confirmar-email/confirm-email-layout/ConfirmEmailMain/ConfirmEmailMain";

/* O link da troca de e-mail: só serve a quem o recebeu, não à busca. */
export const metadata: Metadata = {
  title: "Confirmar e-mail",
  description: "Confirme o novo e-mail da sua conta no Aegir.",
  robots: { index: false },
};

/* O token vem no fragmento (#token=…), que só o navegador lê: a página é toda do cliente. */
export default function Page() {
  return <ConfirmEmailMain />;
}
