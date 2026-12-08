import type { Metadata } from "next";
import AccountDataMain from "./account-data-layout/AccountDataMain/AccountDataMain";

/* Página de cada conta: não tem por que aparecer na busca. */
export const metadata: Metadata = {
  title: "Dados da conta",
  description: "O nome e a senha da sua conta no Aegir.",
  robots: { index: false },
};

export default function Page() {
  return <AccountDataMain />;
}
