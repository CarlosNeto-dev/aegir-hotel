"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { photoThumb } from "@/app/_shared/lib/data/photo-paths";
import { guestFacts, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import styles from "./SuiteChooser.module.scss";

type SuiteChooserProps = {
  suites: readonly SuiteView[];
  current: string;
  onPick: (code: string) => void;
  /* returnFocus: o foco volta ao botão da suíte (Esc), ou já foi para outro lugar (Tab, clique). */
  onClose: (returnFocus: boolean) => void;
};

/* Para onde cada tecla leva a opção ativa; null quando a tecla não é da lista. */
function nextIndex(key: string, index: number, last: number): number | null {
  if (key === "ArrowDown") return Math.min(index + 1, last);
  if (key === "ArrowUp") return Math.max(index - 1, 0);
  if (key === "Home") return 0;
  if (key === "End") return last;
  return null;
}

/* A foto da prévia: a primeira da suíte, ou a da API. */
function coverOf(suite: SuiteView): string {
  return suite.photos[0]?.src ?? suite.photoUrl;
}

/* "60 m² · Até 2": a área (quando o front sabe, sem o terraço) e os hóspedes, sem preço. */
function factsLine(suite: SuiteView): string {
  return guestFacts(suite.details, suite.capacity)
    .filter(([label]) => label === "Área" || label === "Hóspedes")
    .map(([, value]) => value.split(" + ")[0])
    .join(" · ");
}

/*
 * O menu de suítes, "painel com prévia": a lista de nomes à esquerda e, à
 * direita, a foto grande da suíte apontada, que entra com a luz na cal por
 * cima da anterior. A lista segue o padrão listbox do WAI-ARIA APG: o foco
 * fica nela e aria-activedescendant aponta a opção ativa, então as setas não
 * tiram o foco do lugar. Enter ou Espaço escolhem; Esc e Tab fecham. A
 * prévia é aria-hidden: o nome já está na opção. Nenhum preço aqui; o valor
 * só aparece calculado, depois que a estadia está escolhida.
 * Na folha do celular não cabe a foto ao lado: cada opção vira um card com a
 * sua foto e o nome, em duas colunas (só no CSS).
 */
export default function SuiteChooser({ suites, current, onPick, onClose }: SuiteChooserProps) {
  const [active, setActive] = useState(() => Math.max(suites.findIndex(({ code }) => code === current), 0));
  const [under, setUnder] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const baseId = useId();

  const top = suites[active];
  const below = under === null || under === active ? null : suites[under];

  useEffect(() => {
    list.current?.focus({ preventScroll: true });
  }, []);

  /* A anterior fica embaixo enquanto a nova entra, para nunca piscar o fundo. */
  function point(index: number): void {
    if (index === active) return;
    setUnder(active);
    setActive(index);
  }

  /*
   * Esc, ou o Voltar do controle da TV, fecha só a lista; Tab fecha e deixa o
   * foco seguir. Enter e Espaço escolhem; as setas, Home e End apontam.
   */
  function handleKey(event: KeyboardEvent): void {
    if (isBackKey(event.nativeEvent)) {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
      return;
    }

    if (event.key === "Tab") {
      onClose(false);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPick(suites[active].code);
      return;
    }

    const target = nextIndex(event.key, active, suites.length - 1);
    if (target === null) return;
    event.preventDefault();
    point(target);
  }

  return (
    <div className={styles.root} onMouseDown={(event) => event.preventDefault()}>
      <ul
        ref={list}
        className={styles.list}
        role="listbox"
        tabIndex={-1}
        aria-label="Escolher a suíte"
        aria-activedescendant={`${baseId}-${active}`}
        onKeyDown={handleKey}
        onBlur={() => onClose(false)}
      >
        {suites.map((suite, index) => (
          <li
            key={suite.code}
            id={`${baseId}-${index}`}
            className={styles.option}
            style={{ "--i": index } as CSSProperties}
            role="option"
            aria-selected={suite.code === current}
            aria-describedby={`${baseId}-${index}-facts`}
            data-active={index === active || undefined}
            onPointerEnter={() => point(index)}
            onClick={() => onPick(suite.code)}
          >
            {/* A foto do card do celular; no computador ela fica escondida e, lazy, nem baixa. */}
            <img className={styles.thumb} src={photoThumb(coverOf(suite))} alt="" loading="lazy" />
            <span className={styles.name}>{suite.name}</span>
            {suite.code === current && <span className={styles.current}>Atual</span>}
          </li>
        ))}
      </ul>

      {/* Os fatos de cada opção, que a prévia (aria-hidden) só mostra: o leitor de tela os ouve como descrição. */}
      <div className={styles.facts}>
        {suites.map((suite, index) => (
          <span key={suite.code} id={`${baseId}-${index}-facts`}>
            {factsLine(suite)}
          </span>
        ))}
      </div>

      <div className={styles.preview} data-preview aria-hidden="true">
        <div className={styles.frame}>
          <img key={top.code} className={styles.photo} data-on="" src={coverOf(top)} alt="" />
          {below && <img key={`under-${below.code}`} className={styles.photo} src={coverOf(below)} alt="" />}
        </div>
        <p className={styles.caption}>
          <span className={styles.captionName}>{top.name}</span>
          <span className={styles.captionFacts}>{factsLine(top)}</span>
        </p>
      </div>
    </div>
  );
}
