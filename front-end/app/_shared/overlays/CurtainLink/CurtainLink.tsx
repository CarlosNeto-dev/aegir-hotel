"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { pageLabel } from "@/app/_shared/lib/pages";
import { followWithCurtain } from "@/app/_shared/lib/section-nav";

type CurtainLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /* O nome na cortina ("Indo para …"). Sem ele, o nome da página de destino (pageLabel). */
  label?: string;
};

/*
 * Um link para outra página do site que passa pela cortina das seções
 * (SectionCurtain): ela cobre a tela, a rota muda por baixo e ela só abre
 * com a página nova pronta. Continua um <a> com href: Ctrl/⌘/Shift/Alt ou o
 * botão do meio abrem outra aba como sempre, e sem cortina (ou com menos
 * movimento) o Link do Next segue sozinho. O onClick de quem usa roda antes
 * (fechar um menu, por exemplo); se ele segurar o clique, a cortina não entra.
 */
export default function CurtainLink({ href, label, onClick, replace, ...rest }: CurtainLinkProps) {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const navigate = (target: string) => (replace ? router.replace(target) : router.push(target));
    followWithCurtain(event, href, label ?? pageLabel(href), navigate);
  }

  return <Link href={href} replace={replace} onClick={handleClick} {...rest} />;
}
