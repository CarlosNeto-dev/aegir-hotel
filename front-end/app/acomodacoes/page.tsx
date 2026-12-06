import type { Metadata } from "next";
import AccommodationsMain from "./accommodations-layout/AccommodationsMain/AccommodationsMain";

export const metadata: Metadata = {
  title: "Acomodações",
  description: "Todos os jeitos de dormir no Aegir: escolha a suíte e veja cada uma de perto.",
};

export default function Page() {
  return <AccommodationsMain />;
}
