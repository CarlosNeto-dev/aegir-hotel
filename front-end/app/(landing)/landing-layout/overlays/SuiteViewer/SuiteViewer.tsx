"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { getImageProps } from "next/image";
import FactList from "@/app/_shared/catalog/FactList/FactList";
import { capitalize, plural } from "@/app/_shared/lib/data/number-words";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { guestFacts, type SuiteView } from "@/app/_shared/lib/data/suite-details";
import { useModalFocus } from "@/app/_shared/lib/dialog/useModalFocus";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { suitePage } from "@/app/_shared/lib/pages";
import { holdScroll } from "@/app/_shared/lib/section-nav";
import { twoDigits } from "@/app/_shared/lib/two-digits";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
} from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import { usePhotoLevel, type PhotoLevel } from "@/app/_shared/panels/settings-panel/settings-hooks/usePhotoLevel";
import { useOptionalSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useOptionalSettings";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import styles from "./SuiteViewer.module.scss";

type SuiteViewerProps = {
  suites: readonly SuiteView[];
  /* O código aberto; null = fechado. Fica no LandingMain, e a URL não muda. */
  code: string | null;
  onChange: (code: string) => void;
  onClose: () => void;
};

/* As três abas de detalhe; a de tecnologia só aparece se a suíte tiver o que listar. */
type TabId = "suite" | "tecnologia" | "saber";

/* Uma aba da fila. count mostra quantas fotos o ambiente tem. */
type TabItem = { id: string; label: string; count?: number };

/* A mesma fila de abas serve aos ambientes das fotos e às abas de detalhe. */
type TabsProps = {
  label: string;
  items: readonly TabItem[];
  value: string;
  idPrefix: string;
  controls: (id: string) => string;
  className: string;
  tabClassName: string;
  onSelect: (id: string) => void;
};

/* O id da aba de ambientes que mostra todas as fotos. */
const ALL = "todas";

/* O arrasto lateral mínimo (px) para o toque trocar de foto. */
const SWIPE_PX = 44;

/*
 * O aviso do leitor de tela troca em dois passos: primeiro fica vazio, e o
 * texto novo só entra depois deste tempo. Assim um aviso igual ao anterior
 * também é uma mudança.
 */
const SAY_DELAY_MS = 80;

/* O nome de cada ambiente das fotos (o `room` de suite-details.ts). */
const ROOMS: Record<string, string> = {
  quarto: "Quarto",
  banho: "Banho",
  terraço: "Terraço",
  sala: "Sala",
  piscina: "Piscina",
  exterior: "Exterior",
};

/* Os textos fixos do visualizador, num lugar só. */
const TEXT = {
  eyebrow: "Suíte em detalhe",
  close: "Fechar",
  rooms: "Ambientes",
  allRooms: "Todas",
  tabs: "Detalhes da suíte",
  prevPhoto: "Foto anterior",
  nextPhoto: "Próxima foto",
  prevSuite: "Suíte anterior",
  nextSuite: "Próxima suíte",
  about: "O que a suíte tem",
  facts: "Em números",
  amenities: "Comodidades",
  tech: "Tecnologia silenciosa",
  techNote: "Nada pisca e nada apita. O que existe fica à mão da cama e some quando você não precisa.",
  stay: "Capacidade",
  plan: "Como a suíte é organizada",
  planNote: "A ordem dos ambientes, da porta até o mar.",
  priceLead: "a partir de",
  priceTail: "por noite",
  book: "Reservar esta suíte",
} as const;

/* O tamanho da foto no visualizador (o mesmo `sizes` das duas PhotoFragment). */
const VIEW_SIZES = "(min-width: 1100px) 60vw, 100vw";

/* As fotos já pedidas nesta visita: cada uma é pedida uma vez só. */
const warmed = new Set<string>();

/* O índice dentro da lista, dando a volta nas pontas (-1 vira o último). */
function wrap(index: number, length: number): number {
  return ((index % length) + length) % length;
}

/* As fotos de um ambiente (ou todas, se o ambiente não tiver nenhuma). */
function shotsOf(suite: SuiteView | null | undefined, room: string): SuiteView["photos"] {
  const all = suite?.photos ?? [];
  const inRoom = room === ALL ? all : all.filter((photo) => photo.room === room);
  return inRoom.length > 0 ? inRoom : all;
}

/*
 * Pede a foto ao navegador antes de ela entrar na tela, no mesmo tamanho que
 * a PhotoFragment vai pedir (mesmo srcset e sizes): quando a pessoa chega
 * nela, já está no cache e não aparece o fundo vazio enquanto baixa.
 * Um Image solto, não um <link rel="preload">: o preload que não é usado em
 * poucos segundos vira um aviso no console, e estas fotos só são usadas
 * quando a pessoa abre a suíte (às vezes nunca).
 */
function warm(src: string, level: PhotoLevel): void {
  // O mesmo arquivo em outro nível de "Gráficos" é outro pedido.
  const key = `${src}|${level.sizes}|${level.quality}`;
  if (warmed.has(key)) return;
  warmed.add(key);

  const { props } = getImageProps({
    src,
    alt: "",
    fill: true,
    sizes: level.sizes,
    quality: level.quality,
    unoptimized: /^https?:\/\//.test(src),
  });
  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = "low";
  if (props.sizes) image.sizes = props.sizes;
  if (props.srcSet) image.srcset = props.srcSet;
  image.src = props.src;
}

/* O nome de um ambiente na tela; um ambiente fora de ROOMS mostra o próprio código, com maiúscula. */
function roomName(room: string): string {
  return room ? (ROOMS[room] ?? capitalize(room)) : "";
}

/* "1 foto", "3 fotos": o número de fotos que o leitor de tela ouve em cada aba. */
function photoCount(count: number): string {
  return plural(count, "foto", "fotos");
}

/*
 * Uma fila de abas ARIA: as setas, Home e End trocam e já levam o foco
 * para a aba nova (a aba ativa é a única no Tab).
 */
function Tabs({
  label,
  items,
  value,
  idPrefix,
  controls,
  className,
  tabClassName,
  onSelect,
}: TabsProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = items.findIndex((item) => item.id === value);
    const next =
      event.key === "ArrowRight"
        ? wrap(at + 1, items.length)
        : event.key === "ArrowLeft"
          ? wrap(at - 1, items.length)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? items.length - 1
              : -1;
    if (next === -1) return;
    event.preventDefault();
    onSelect(items[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className={className} role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-${item.id}`}
            className={tabClassName}
            aria-selected={selected}
            aria-controls={controls(item.id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(item.id)}
          >
            {item.label}
            {item.count !== undefined && (
              <>
                <span aria-hidden="true">{item.count}</span>
                <span className={styles.hidden}>, {photoCount(item.count)}</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* Um bloco de uma aba de detalhe, com o título opcional em cima. */
function Block({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className={styles.block}>
      {title && <h3 className={styles.legend}>{title}</h3>}
      {children}
    </div>
  );
}

/* Uma lista simples de textos, no estilo de lista do visualizador. */
function Bullets({ items }: { items: readonly string[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item}>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/*
 * O visualizador da suíte: fotos por ambiente à esquerda (ou em cima, no
 * celular) e três abas de detalhe. A pele é a do SidePanel; abre por portal
 * no <body>, e o resto da página fica inerte enquanto ele está aberto.
 */
export default function SuiteViewer({ suites, code, onChange, onClose }: SuiteViewerProps) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [shownCode, setShownCode] = useState<string | null>(null);
  const [seenCode, setSeenCode] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("suite");
  const [room, setRoom] = useState(ALL);
  const [photoAt, setPhotoAt] = useState(0);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  // O arquivo que as PhotoFragment do visualizador vão pedir, no peso de "Gráficos".
  // Sem os Ajustes salvos ainda, nada é pré-aquecido: seria o arquivo de outro nível.
  const { sizes: viewSizes, quality: viewQuality } = usePhotoLevel(VIEW_SIZES);
  const levelReady = useOptionalSettings()?.ready ?? true;
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const touch = useRef({ x: 0, y: 0 });
  const sayTimer = useRef(0);

  const open = code !== null;

  /* Fechado, o conteúdo fica o da última suíte, para a saída não piscar vazia. */
  if (code !== null && code !== shownCode) setShownCode(code);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTab("suite");
  }
  /*
   * Trocar de suíte com o visualizador aberto: a foto da anterior fica por
   * baixo até a nova chegar, e a nova entra pela luz (como entre fotos).
   */
  if (shownCode !== seenCode) {
    const before = shotsOf(suites.find((item) => item.code === seenCode), room);
    const beforeSrc = before.length > 0 ? before[wrap(photoAt, before.length)].src : null;
    const keep = open && wasOpen && typeof window !== "undefined" && !prefersLessMotion();
    setSeenCode(shownCode);
    setRoom(ALL);
    setPhotoAt(0);
    setLeaving(keep ? beforeSrc : null);
  }

  const at = suites.findIndex((suite) => suite.code === shownCode);
  const suite = at === -1 ? null : suites[at];

  useEffect(() => setHost(document.body), []);

  useEffect(() => {
    if (!open) return;
    holdScroll(true);
    return () => holdScroll(false);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    bodyRef.current?.scrollTo({ top: 0 });
  }, [shownCode]);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  /*
   * As capas de todas as suítes baixam junto com a página (a tela de
   * carregamento espera o catálogo): abrir ou trocar de suíte não pisca.
   */
  useEffect(() => {
    if (!levelReady) return;
    const level = { sizes: viewSizes, quality: viewQuality };
    suites.forEach((item) => item.photos[0] && warm(item.photos[0].src, level));
  }, [suites, levelReady, viewSizes, viewQuality]);

  /* Aberta, as outras fotos desta suíte também vêm antes do clique. */
  useEffect(() => {
    if (!open || !levelReady) return;
    const level = { sizes: viewSizes, quality: viewQuality };
    suites.find((item) => item.code === shownCode)?.photos.forEach((photo) => warm(photo.src, level));
  }, [open, shownCode, suites, levelReady, viewSizes, viewQuality]);

  useModalFocus({ open, root: rootRef, panel: panelRef, initial: closeRef, onClose });

  if (!host) return null;

  const all = suite?.photos ?? [];
  const roomOrder = [...new Set(all.map((photo) => photo.room).filter(Boolean))];
  const shots = shotsOf(suite, room);
  const shotAt = shots.length > 0 ? wrap(photoAt, shots.length) : 0;
  const shot = shots[shotAt];
  const badge = shot ? roomName(shot.room) : "";
  /* A foto nova espera escondida (a velha à vista) até chegar; aí a luz passa. */
  const entering = !leaving ? "" : loaded === shot?.src ? styles.light : styles.waiting;

  const roomTabs: TabItem[] = [
    { id: ALL, label: TEXT.allRooms, count: all.length },
    ...roomOrder.map((id) => {
      const count = all.filter((photo) => photo.room === id).length;
      return { id, label: roomName(id), count: count > 1 ? count : undefined };
    }),
  ];

  const details = suite?.details ?? null;
  const detailTabs: TabItem[] = [
    { id: "suite", label: "A suíte" },
    ...(details && details.tech.length > 0 ? [{ id: "tecnologia", label: "Tecnologia" }] : []),
    { id: "saber", label: "Para saber" },
  ];
  const activeTab = detailTabs.some((item) => item.id === tab) ? tab : "suite";

  const before = at === -1 ? null : suites[wrap(at - 1, suites.length)];
  const after = at === -1 ? null : suites[wrap(at + 1, suites.length)];
  const shard = details?.shard ?? shardFor(Math.max(at, 0));
  const alt = suite ? (badge ? `${suite.name}: ${badge.toLowerCase()}` : suite.name) : "";
  const stayRows = details
    ? [
        ...(details.adultsOnly ? [["Crianças", "Só para adultos"] as const] : []),
        ...(details.facts.some(([label]) => label === "Unidades")
          ? []
          : [["Unidades", String(details.units)] as const]),
      ]
    : [];

  /* Avisa o leitor de tela (a região role="status"), em dois passos (ver SAY_DELAY_MS). */
  const say = (text: string) => {
    window.clearTimeout(sayTimer.current);
    setStatus("");
    sayTimer.current = window.setTimeout(() => setStatus(text), SAY_DELAY_MS);
  };

  const showPhoto = (index: number, nextRoom = room) => {
    if (!suite || !shot) return;
    const list = nextRoom === ALL ? all : all.filter((photo) => photo.room === nextRoom);
    const target = (list.length > 0 ? list : all)[wrap(index, list.length || all.length)];
    if (!prefersLessMotion() && target.src !== shot.src) setLeaving(shot.src);
    const label = roomName(target.room);
    say(
      `Foto ${wrap(index, list.length || all.length) + 1} de ${list.length || all.length}. ` +
        (label ? `${label}. ` : "") +
        target.caption,
    );
  };

  const stepPhoto = (direction: number) => {
    if (shots.length < 2) return;
    showPhoto(shotAt + direction);
    setPhotoAt(shotAt + direction);
  };

  const selectRoom = (id: string) => {
    if (id === room || !shot) return;
    /* Voltar para "Todas" continua na foto que estava na tela. */
    const list = id === ALL ? all : all.filter((photo) => photo.room === id);
    const same = list.indexOf(shot);
    const next = same === -1 ? 0 : same;
    showPhoto(next, id);
    setRoom(id);
    setPhotoAt(next);
  };

  const goSuite = (step: number) => {
    if (at === -1 || suites.length < 2) return;
    const next = suites[wrap(at + step, suites.length)];
    onChange(next.code);
    say(`${next.name}, ${wrap(at + step, suites.length) + 1} de ${suites.length}.`);
  };

  /*
   * A aba de detalhe troca na hora, sem esmaecer: o movimento fica com a
   * pílula das abas. Um esmaecer aqui mostrava a aba velha por baixo (parecia
   * voltar) e, clicando rápido, piscava.
   */
  const selectTab = (id: TabId) => {
    if (id !== activeTab) setTab(id);
  };

  const onTouchStart = (event: TouchEvent) => {
    const point = event.changedTouches[0];
    touch.current = { x: point.clientX, y: point.clientY };
  };

  const onTouchEnd = (event: TouchEvent) => {
    const point = event.changedTouches[0];
    const dx = point.clientX - touch.current.x;
    const dy = point.clientY - touch.current.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    stepPhoto(dx < 0 ? 1 : -1);
  };

  /* O conteúdo de uma aba de detalhe. */
  const paneContent = (id: TabId) =>
    suite && (
      <>
        {id === "suite" && (
          <>
            <Block>
              <p className={styles.text}>{suite.description}</p>
            </Block>
            {details && details.features.length > 0 && (
              <Block title={TEXT.about}>
                <Bullets items={details.features} />
              </Block>
            )}
            <Block title={TEXT.facts}>
              <FactList facts={guestFacts(details, suite.capacity)} />
            </Block>
            {suite.amenities.length > 0 && (
              <Block title={TEXT.amenities}>
                <Bullets items={suite.amenities.map((amenity) => amenity.name)} />
              </Block>
            )}
          </>
        )}

        {id === "tecnologia" && details && (
          <Block title={TEXT.tech}>
            <p className={styles.text}>{TEXT.techNote}</p>
            <Bullets items={details.tech} />
          </Block>
        )}

        {id === "saber" && (
          <>
            <div className={styles.stay}>
              <p className={styles.price}>
                <span>{TEXT.priceLead}</span>
                <b>{formatPrice(suite.nightlyRate)}</b>
                <span>{TEXT.priceTail}</span>
              </p>
              <CurtainLink href={suitePage(suite.code)} label={suite.name} className={styles.book}>
                {TEXT.book}
                <span className={styles.hidden}>: {suite.name}</span>
              </CurtainLink>
            </div>
            {stayRows.length > 0 && (
              <Block title={TEXT.stay}>
                <FactList facts={stayRows} />
              </Block>
            )}
            {details && (
              <Block title={TEXT.plan}>
                <p className={styles.text}>{TEXT.planNote}</p>
                <ol className={styles.sequence}>
                  {details.sequence.map((step) => (
                    <li key={step}>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <Bullets items={details.plan} />
              </Block>
            )}
          </>
        )}
      </>
    );

  return createPortal(
    <div ref={rootRef} className={styles.root} data-open={open ? "" : undefined}>
      <div className={styles.backdrop} aria-hidden="true" onClick={onClose} />

      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="suite-viewer-title"
      >
        <div className={styles.head}>
          <div className={styles.heading}>
            <span className={styles.eyebrow}>{TEXT.eyebrow}</span>
            <h2 id="suite-viewer-title" className={styles.title}>
              {suite?.name}
            </h2>
            {details && <span className={styles.kicker}>{details.kicker}</span>}
          </div>
          <button ref={closeRef} type="button" className={styles.close} onClick={onClose}>
            <IconClose />
            <span>{TEXT.close}</span>
          </button>
        </div>

        {suite && shot && (
          <>
            <div ref={scrollRef} className={styles.scroll}>
              <div className={styles.stage}>
                {all.length > 1 && (
                  <Tabs
                    label={TEXT.rooms}
                    items={roomTabs}
                    value={room}
                    idPrefix="suite-viewer-room"
                    controls={() => "suite-viewer-view"}
                    className={styles.rooms}
                    tabClassName={styles.room}
                    onSelect={selectRoom}
                  />
                )}

                <div
                  id="suite-viewer-view"
                  className={styles.view}
                  role={all.length > 1 ? "tabpanel" : undefined}
                  aria-labelledby={all.length > 1 ? `suite-viewer-room-${room}` : undefined}
                >
                  <figure className={styles.figure}>
                    <div
                      className={styles.frame}
                      onTouchStart={onTouchStart}
                      onTouchEnd={onTouchEnd}
                      onAnimationEnd={() => setLeaving(null)}
                    >
                      {/* A mesma chave da foto que era a atual: o React move a imagem já
                          carregada para baixo, em vez de criar outra (que piscaria vazia). */}
                      {leaving && leaving !== shot.src && (
                        <PhotoFragment
                          key={leaving}
                          className={styles.photo}
                          src={leaving}
                          shard={shard}
                          alt=""
                          sizes={VIEW_SIZES}
                        />
                      )}
                      <PhotoFragment
                        key={shot.src}
                        className={`${styles.photo} ${entering}`}
                        src={shot.src}
                        shard={shard}
                        alt={alt}
                        sizes={VIEW_SIZES}
                        priority
                        onLoad={() => setLoaded(shot.src)}
                      />
                      {badge && <span className={styles.badge}>{badge}</span>}
                      {shots.length > 1 && (
                        <div className={styles.capsule}>
                          <button
                            type="button"
                            className={styles.arrow}
                            aria-label={TEXT.prevPhoto}
                            onClick={() => stepPhoto(-1)}
                          >
                            <IconChevronLeft />
                          </button>
                          <span className={styles.count} aria-hidden="true">
                            {shotAt + 1} / {shots.length}
                          </span>
                          <button
                            type="button"
                            className={styles.arrow}
                            aria-label={TEXT.nextPhoto}
                            onClick={() => stepPhoto(1)}
                          >
                            <IconChevronRight />
                          </button>
                        </div>
                      )}
                    </div>
                    <figcaption className={styles.caption}>{shot.caption}</figcaption>
                  </figure>
                </div>
              </div>

              <div ref={bodyRef} className={styles.body}>
                <Tabs
                  label={TEXT.tabs}
                  items={detailTabs}
                  value={activeTab}
                  idPrefix="suite-viewer-tab"
                  controls={(id) => `suite-viewer-pane-${id}`}
                  className={styles.tabs}
                  tabClassName={styles.tab}
                  onSelect={(id) => selectTab(id as TabId)}
                />

                <div
                  key={`${suite.code}-${activeTab}`}
                  id={`suite-viewer-pane-${activeTab}`}
                  className={styles.pane}
                  role="tabpanel"
                  aria-labelledby={`suite-viewer-tab-${activeTab}`}
                  tabIndex={0}
                >
                  {paneContent(activeTab)}
                </div>
              </div>
            </div>

            <div className={styles.foot}>
              {before && after && suites.length > 1 && (
                <>
                  <button
                    type="button"
                    className={styles.step}
                    aria-label={`${TEXT.prevSuite}: ${before.name}`}
                    onClick={() => goSuite(-1)}
                  >
                    <IconChevronLeft />
                    <span>{TEXT.prevSuite}</span>
                  </button>
                  <span className={styles.order} aria-hidden="true">
                    {twoDigits(at + 1)} / {twoDigits(suites.length)}
                  </span>
                  <button
                    type="button"
                    className={styles.step}
                    aria-label={`${TEXT.nextSuite}: ${after.name}`}
                    onClick={() => goSuite(1)}
                  >
                    <span>{TEXT.nextSuite}</span>
                    <IconChevronRight />
                  </button>
                </>
              )}
            </div>
          </>
        )}

        <p className={styles.hidden} role="status" aria-live="polite" aria-atomic="true">
          {status}
        </p>
      </div>
    </div>,
    host,
  );
}
