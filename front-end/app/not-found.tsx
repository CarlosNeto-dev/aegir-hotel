import type { Metadata } from "next";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import StatusPage from "@/app/_shared/status-page/StatusPage/StatusPage";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false },
};

/* Um endereço que não existe: o cartão diz isso e leva de volta ao início. */
export default function NotFound() {
  return (
    <StatusPage
      title="Página não encontrada"
      message="Este endereço não leva a nenhuma página do Aegir. Talvez o link tenha mudado."
    >
      <CurtainLink href="/">
        Voltar ao início
      </CurtainLink>
    </StatusPage>
  );
}
