"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AriaAttributes, MouseEvent, ReactNode } from "react";
import { scrollToSection } from "../../header-hooks/scroll-to-section";

type SectionLinkProps = {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
  onNavigate?: () => void;
} & AriaAttributes;

/*
 * Um link para uma seção da landing. Na landing, rola até ela sem trocar de
 * página; fora dela, ou com Cmd, Ctrl ou Shift, é um link comum para /#secao.
 */
export default function SectionLink({
  href,
  className,
  children,
  onNavigate,
  ...aria
}: SectionLinkProps) {
  const pathname = usePathname();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onNavigate?.();
    if (pathname !== "/") return;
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
