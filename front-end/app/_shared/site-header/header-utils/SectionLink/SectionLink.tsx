"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { AriaAttributes, MouseEvent, ReactNode } from "react";
import { followWithCurtain } from "@/app/_shared/lib/section-nav";
import { scrollToSection, sectionLabel } from "@/app/_shared/site-header/header-hooks/scroll-to-section";

type SectionLinkProps = {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
  onNavigate?: () => void;
} & AriaAttributes;

/*
 * Um link para uma seção da landing. Na landing, rola até ela sem trocar de
 * página; fora dela, volta para /#secao atrás da cortina, com o nome da
 * seção. Com Cmd, Ctrl ou Shift, é um link comum (outra aba ou janela).
 */
export default function SectionLink({
  href,
  className,
  children,
  onNavigate,
  ...aria
}: SectionLinkProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onNavigate?.();
    if (pathname !== "/") {
      followWithCurtain(event, `/${href}`, sectionLabel(href.slice(1)), router.push);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    /* Só segura o clique se a seção existir na página; senão o link segue normal. */
    if (scrollToSection(href.slice(1))) event.preventDefault();
  }

  return (
    <Link href={`/${href}`} className={className} onClick={handleClick} {...aria}>
      {children}
    </Link>
  );
}
