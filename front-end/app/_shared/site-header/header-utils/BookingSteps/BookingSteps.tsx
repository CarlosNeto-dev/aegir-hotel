"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import { PAGES } from "@/app/_shared/lib/pages";
import { followWithCurtain } from "@/app/_shared/lib/section-nav";
import { usePillIndicator } from "@/app/_shared/site-header/header-hooks/usePillIndicator";
import { bookingStep } from "@/app/_shared/site-header/header-utils/header-routes";
import navStyles from "@/app/_shared/site-header/header-utils/HeaderNavList/HeaderNavList.module.scss";
import styles from "./BookingSteps.module.scss";

/* O nome da etapa enquanto a suíte não foi escolhida ou o nome não chegou. */
const PENDING = "Sua suíte";

/*
 * As etapas da reserva no header: Acomodações › a suíte. Usam as classes da
 * lista da landing (HeaderNavList), então a pílula tem o mesmo visual e a
 * mesma bolinha que desliza; o ativo é a página (aria-current="page").
 * Na lista, a segunda etapa fica apagada e não é link: a suíte ainda não foi
 * escolhida. Na página da suíte, "Acomodações" volta à lista com o #codigo,
 * para a lista abrir na suíte de onde a pessoa veio, atrás da cortina da
 * landing (como o "Ver a suíte" na ida).
 * No celular, na página da suíte, o nome sai do header (ele já é o título da
 * página) e "Acomodações" vira só um "‹" redondo, antes da marca: o voltar.
 * O texto continua lá para o leitor de tela (visually-hidden).
 * O nome vem do catálogo da API (o nome só existe lá), a mesma busca da
 * página (CatalogProvider, no layout raiz). Enquanto ele não
 * chega, ou se o código não existe, a etapa diz "Sua suíte": nunca o nome
 * de outra suíte.
 */
export default function BookingSteps() {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useCatalog();
  const rootRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLLIElement>(null);
  const current = bookingStep(pathname);
  const code = current.step === "suite" ? current.code : null;
  const name = (code && data?.find((type) => type.code === code)?.name) || PENDING;
  const back = code ? `${PAGES.accommodations}#${encodeURIComponent(code)}` : PAGES.accommodations;
  usePillIndicator(rootRef, '[aria-current="page"]', `${pathname}|${name}`);

  /*
   * A etapa da suíte fica com a largura do texto em px, e o CSS a anima:
   * trocar "Sua suíte" pelo nome (ou um nome por outro) faz a pílula crescer
   * ou encolher junto com a bolinha, em vez de mudar de tamanho num quadro e
   * dar um tranco para o lado (ela é centralizada). A primeira medida não
   * anima: de auto para px não há transição.
   * Mede de novo sempre que o texto muda de tamanho sem mudar de nome (a
   * fonte da página chega depois da primeira medida, o tamanho do texto nos
   * Ajustes, o zoom): medir só na troca de nome deixava o nome cortado.
   */
  useLayoutEffect(() => {
    const step = stepRef.current;
    const label = step?.firstElementChild;
    if (!step || !(label instanceof HTMLElement)) return;

    const fit = () => {
      step.style.width = `${label.offsetWidth}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(label);
    return () => observer.disconnect();
  }, [name, code]);

  return (
    <nav aria-label="Etapas da reserva">
      <div ref={rootRef} className={navStyles.root} style={{ "--ind-o": 0 } as CSSProperties}>
        <span className={`${navStyles.indicator} ${styles.indicator}`} aria-hidden="true" />
        <ol className={`${navStyles.list} ${styles.list}`} data-step={current.step}>
          <li data-current={!code || undefined}>
            <Link
              href={back}
              onClick={code ? (event) => followWithCurtain(event, back, "Acomodações", router.push) : undefined}
              className={navStyles.link}
              aria-current={code ? undefined : "page"}
            >
              {code && <i className={styles.back} data-back="" aria-hidden="true" />}
              <span className={styles.backText}>Acomodações</span>
            </Link>
          </li>
          <li className={styles.separator} aria-hidden="true">
            ›
          </li>
          <li ref={stepRef} className={styles.step} data-current={code ? true : undefined}>
            {code ? (
              <span className={navStyles.link} aria-current="page">
                {name}
              </span>
            ) : (
              <span className={`${navStyles.link} ${styles.pending}`}>{PENDING}</span>
            )}
          </li>
        </ol>
      </div>
    </nav>
  );
}
