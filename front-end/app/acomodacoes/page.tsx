import type { Metadata } from "next";
import AccommodationsMain from "@/app/acomodacoes/accommodations-layout/AccommodationsMain/AccommodationsMain";

export const metadata: Metadata = {
  title: "Acomodações",
  description: "Todos os jeitos de dormir no Aegir: escolha a suíte e veja cada uma de perto.",
};

/* A lista de acomodações: o catálogo e a tela moram no AccommodationsMain, um componente de cliente. */
export default function Page() {
  return <AccommodationsMain />;
}
