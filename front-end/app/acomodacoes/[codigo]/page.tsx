import type { Metadata } from "next";
import BookingMain from "@/app/acomodacoes/[codigo]/booking-layout/BookingMain/BookingMain";
import { codeFromAddress } from "@/app/_shared/lib/pages";

type PageProps = {
  params: Promise<{ codigo: string }>;
};

export const metadata: Metadata = {
  title: "Reservar",
  description: "Escolha a suíte, as datas e os hóspedes da sua estadia no Aegir.",
};

/*
 * O código da suíte é o último pedaço do endereço (/acomodacoes/<codigo>) e
 * é lido aqui, no servidor: assim o BookingMain recebe uma string pronta.
 * O Next entrega o segmento ainda codificado, então ele volta ao texto real.
 */
export default async function Page({ params }: PageProps) {
  const { codigo } = await params;
  return <BookingMain initialCode={codeFromAddress(codigo)} />;
}
