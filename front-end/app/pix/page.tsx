import type { Metadata } from "next";
import PixMain from "@/app/pix/pix-layout/PixMain/PixMain";

/* O link de um pagamento: só serve a quem o recebeu, não à busca. */
export const metadata: Metadata = {
  title: "Pagamento PIX",
  description: "Confirme o pagamento PIX da sua reserva no Aegir.",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

/*
 * No Next 15 os parâmetros da busca chegam como Promise. `?token=a&token=b`
 * vira uma lista: vale o primeiro, como faria o navegador num formulário.
 */
export default async function Page({ searchParams }: PageProps) {
  const { token } = await searchParams;
  const value = Array.isArray(token) ? token[0] : token;
  return <PixMain token={value ?? ""} />;
}
