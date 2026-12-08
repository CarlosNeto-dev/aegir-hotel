import type { Metadata } from "next";
import MyBookingsMain from "@/app/minhas-reservas/my-bookings-layout/MyBookingsMain/MyBookingsMain";

/* Página de cada conta: não tem por que aparecer na busca. */
export const metadata: Metadata = {
  title: "Minhas reservas",
  description: "As suas reservas no Aegir: datas, acomodação, valor e status.",
  robots: { index: false },
};

export default function Page() {
  return <MyBookingsMain />;
}
