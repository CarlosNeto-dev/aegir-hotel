import type { Metadata } from "next";
import BookingMain from "./booking-layout/BookingMain/BookingMain";
import { firstParam } from "./booking-utils/booking-state";

export const metadata: Metadata = {
  title: "Reservar",
  description: "Escolha a suíte, as datas e os hóspedes da sua estadia no Aegir.",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/*
 * O código da suíte vem do ?suite= e é lido aqui, no servidor: assim o
 * BookingMain recebe uma string pronta, sem useSearchParams (que pediria um
 * Suspense em volta da página inteira).
 */
export default async function Page({ searchParams }: PageProps) {
  const { suite } = await searchParams;
  return <BookingMain initialCode={firstParam(suite)} />;
}
