import type { Metadata } from "next";
import AccommodationsMain from "./accommodations-layout/AccommodationsMain/AccommodationsMain";

export const metadata: Metadata = {
  title: "Acomodações",
  description:
    "Os tipos de acomodação do Aegir, com capacidade, diária e amenidades.",
};

export default function Page() {
  return <AccommodationsMain />;
}
