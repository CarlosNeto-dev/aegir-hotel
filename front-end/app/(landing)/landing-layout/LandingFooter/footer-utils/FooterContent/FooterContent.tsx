"use client";

import type { CSSProperties, Ref } from "react";
import { ADDRESS, CANCEL_HOURS, CONTACT } from "@/app/_shared/lib/data/hotel-info";
import { ISLAND } from "@/app/_shared/lib/data/island";
import { PLACES, thumbSrc } from "@/app/_shared/lib/data/places";
import { CTA } from "@/app/_shared/lib/pages";
import { twoDigits } from "@/app/_shared/lib/two-digits";
import { NAV_ITEMS } from "@/app/_shared/site-header/header-utils/header-items";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import { TEAM } from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/credits";
import FooterInfo from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/FooterInfo/FooterInfo";
import FooterLegal from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/FooterLegal/FooterLegal";
import styles from "./FooterContent.module.scss";

type FooterContentProps = {
  /* No modo Fragmentos as fotos só aparecem quando o fragmento pousa nelas. */
  awaiting?: boolean;
  contentRef?: Ref<HTMLDivElement>;
};

/* Quantas fotos e quantas seções: a faixa e os cartões se dividem pela metade no tablet. */
const STRIP = {
  "--ft-places": PLACES.length,
  "--ft-places-half": Math.ceil(PLACES.length / 2),
} as CSSProperties;

const CARDS = {
  "--ft-sections": NAV_ITEMS.length,
  "--ft-sections-half": Math.ceil(NAV_ITEMS.length / 2),
} as CSSProperties;

/* O cartão "A ilha" usa o mapa de relevo: no tema escuro, o mapa escuro (troca pelo CSS). */
const DARK_MAP = { "--photo-dark": `url(${thumbSrc(ISLAND.map.dark)})` } as CSSProperties;

/*
 * O conteúdo do rodapé: a faixa de fotos dos lugares (onde os fragmentos
 * pousam), a chamada para reservar, as informações práticas, a equipe, as
 * seções em cartões e a linha final.
 */
export default function FooterContent({ awaiting = false, contentRef }: FooterContentProps) {
  const { data } = useCatalog();
  /* O nome de uma acomodação é o da API; sem catálogo, a foto fica só com a legenda. */
  const apiName = (id: string) => data?.find((type) => type.code === id)?.name;

  return (
    <div ref={contentRef} className={styles.root} data-awaiting={awaiting ? "" : undefined}>
      <div className={styles.places}>
        <span className={styles.kicker}>Os lugares do Aegir</span>
        <ul className={styles.strip} style={STRIP}>
          {PLACES.map((place, index) => (
            <li
              key={place.id}
              className={styles.thumb}
              data-slot={index}
              title={place.group === "suite" ? apiName(place.id) : place.title}
            >
              <PhotoFragment
                className={styles.slotPhoto}
                photo={place.photo}
                shard={place.shard}
                alt={apiName(place.id) ?? place.title}
                sizes="7rem"
              />
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.closing}>
        <div className={styles.intro}>
          <span className={styles.kicker}>Até breve</span>
          <h2 className={styles.title}>
            Até o próximo <em>pôr do sol.</em>
          </h2>
          <p className={styles.lead}>
            Reserve direto com o hotel: café da manhã incluído, cancelamento sem custo até{" "}
            {CANCEL_HOURS} horas antes do check-in
            {" "}e um anfitrião a uma mensagem de distância, a qualquer hora.
          </p>
          <div className={styles.actions}>
            <CurtainLink href={CTA.href} className={styles.book}>
              {CTA.label}
            </CurtainLink>
            <a className={styles.mail} href={`mailto:${CONTACT.email}`}>
              {CONTACT.email}
            </a>
          </div>
          <dl className={styles.contact}>
            <div>
              <dt>Endereço</dt>
              <dd>
                {ADDRESS.area}
                <br />
                {ADDRESS.region}
              </dd>
            </div>
            <div>
              <dt>Telefone</dt>
              <dd>{CONTACT.phone}</dd>
            </div>
            <div>
              <dt>Instagram</dt>
              <dd>{CONTACT.instagram}</dd>
            </div>
          </dl>
        </div>
      </div>

      <FooterInfo />

      <div className={styles.team}>
        <span className={styles.kicker}>Quem fez o Aegir</span>
        <ul className={styles.members} style={{ "--team": TEAM.length } as CSSProperties}>
          {TEAM.map((member) => (
            <li key={member.name}>
              <span className={styles.name}>{member.name}</span>
              <span className={styles.role}>{member.role}</span>
              {/* Sem perfil, sem linha: "GitHub a confirmar" parecia anotação interna. */}
              {member.github && (
                <a
                  className={styles.link}
                  href={`https://github.com/${member.github}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                  <span aria-hidden="true"> ↗</span>
                  {/* Sem isto, a lista de links do leitor tem vários "GitHub" iguais. */}
                  <span className={styles.srOnly}>
                    {` de ${member.name}, abre em outra aba`}
                  </span>
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/*
       * As seções em cartões, como o menu do celular: foto, número e nome.
       * São os mesmos links do header (cortina "Indo para" e # na URL).
       */}
      <nav className={styles.nav} aria-label="Seções da página, rodapé">
        <span className={styles.kicker}>Volte a qualquer parte</span>
        <ul className={styles.cards} style={CARDS}>
          {NAV_ITEMS.map((item, index) => (
            <li key={item.id}>
              <SectionLink href={item.href} className={styles.card}>
                <span
                  className={styles.cardPhoto}
                  style={{ backgroundImage: `url(${item.photo})`, ...(item.id === "ilha" && DARK_MAP) }}
                  data-dark-map={item.id === "ilha" ? "" : undefined}
                  aria-hidden="true"
                />
                <span className={styles.cardText}>
                  <small>{twoDigits(index + 1)}</small>
                  <b>{item.label}</b>
                  <span>{item.summary}</span>
                </span>
              </SectionLink>
            </li>
          ))}
        </ul>
      </nav>

      <FooterLegal />
    </div>
  );
}
