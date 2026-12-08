import type { Metadata } from "next";
import ResetPasswordMain from "@/app/redefinir-senha/reset-password-layout/ResetPasswordMain/ResetPasswordMain";

/* O link de recuperação: só serve a quem o recebeu, não à busca. */
export const metadata: Metadata = {
  title: "Redefinir senha",
  description: "Crie uma senha nova para a sua conta no Aegir.",
  robots: { index: false },
};

/* O token vem no fragmento (#token=…), que só o navegador lê: a página é toda do cliente. */
export default function Page() {
  return <ResetPasswordMain />;
}
