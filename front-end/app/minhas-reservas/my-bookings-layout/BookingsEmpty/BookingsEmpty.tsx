"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { photoSrc } from "@/app/_shared/lib/data/photo-paths";
import { CTA } from "@/app/_shared/lib/pages";
import { goToLanding } from "@/app/_shared/lib/section-nav";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import styles from "./BookingsEmpty.module.scss";

const TEXT = {
  lead: "Você ainda não tem reservas.",
  sub: "Quando reservar, cada estadia aparece aqui com as datas, a acomodação e o status.",
  browse: "Ver acomodações",
  hotel: "Conhecer o hotel",
  hotelCurtain: "O hotel",
  caption: "Milos",
  message: "Sua primeira estadia ainda está por escrever.",
  stamp: "SELO",
  lines: ["Chegada", "Saída", "Acomodação"],
  imprint: "Aegir · Milos, Cíclades",
} as const;

/*
 * O vazio de "Minhas reservas" como um cartão-postal ainda não enviado: a
 * frente com a foto e o verso em branco, com o selo vazio. Sem carimbo, porque
 * ainda não existe uma estadia com data. O postal é só enfeite (aria-hidden):
 * o sentido está no texto e nos dois links.
 */
export default function BookingsEmpty() {
  const router = useRouter();

  /*
   * A landing é a página mais pesada do site: sem a cortina, o clique ficava
   * mais de um segundo sem resposta. Com Ctrl/⌘/Shift, o link abre em outra
   * aba ou janela, e a cortina não entra.
   */
  function handleHotelClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (goToLanding(TEXT.hotelCurtain, router.push)) event.preventDefault();
  }

  return (
    <div className={styles.root}>
      <div className={styles.text}>
        <p className={styles.lead}>{TEXT.lead}</p>
        <p className={styles.sub}>{TEXT.sub}</p>

        <div className={styles.actions}>
          <CurtainLink className={styles.primary} href={CTA.href}>
            {TEXT.browse}
          </CurtainLink>
          <Link className={styles.secondary} href="/" onClick={handleHotelClick}>
            {TEXT.hotel}
          </Link>
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.postcard} aria-hidden="true">
          <div className={styles.front}>
            <img src={photoSrc("suite-cliff-pool")} alt="" loading="lazy" decoding="async" />
            <p>{TEXT.caption}</p>
          </div>

          <div className={styles.back}>
            <p className={styles.message}>{TEXT.message}</p>
            <span className={styles.divider} />
            <div className={styles.address}>
              <span className={styles.stamp}>{TEXT.stamp}</span>
              <ul className={styles.lines}>
                {TEXT.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <p className={styles.imprint}>{TEXT.imprint}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
