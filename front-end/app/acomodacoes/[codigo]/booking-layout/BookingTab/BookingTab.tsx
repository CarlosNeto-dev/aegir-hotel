"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import { createBooking } from "@/app/_shared/lib/api/endpoints/bookings";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { PREVIEW_HASH } from "@/app/_shared/lib/device/tv-detect";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { PAGES, pageLabel } from "@/app/_shared/lib/pages";
import { curtainTo } from "@/app/_shared/lib/section-nav";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { canBook, estimateTotal, type Stay } from "../../booking-utils/booking-state";
import { FAILED_MS, holdReducer, type HoldState } from "../../booking-utils/hold-machine";
import HoldButton, { type HoldText } from "../HoldButton/HoldButton";
import styles from "./BookingTab.module.scss";

type BookingTabProps = {
  suite: SuiteView;
  stay: Stay;
  today: string;
  /*
   * Onde mora o resumo ("Sua estadia…"), quando não é ao lado da pílula: na
   * TV, o pé do painel "Sua reserva", e a pílula no centro da tela. null:
   * o lugar ainda não existe (o primeiro quadro), e o resumo espera.
   */
  infoSlot?: HTMLElement | null;
};

/* Por que a reserva não saiu: não havia suíte livre, ou algo no caminho falhou. */
type Refusal = "unavailable" | "error";

/* A estadia já escolhida e válida, com as datas certas (sem null). */
type Chosen = { checkIn: string; checkOut: string; guests: number };

const REST_TOP = "Segure para reservar";

/*
 * Na TV a pílula fala do controle: "OK" é a tecla que se segura. Sem conta, o
 * OK só abre o Entrar (não há o que segurar), e a pílula diz isso.
 */
const TV_REST_TOP = "Segure OK para reservar";
const SIGN_IN_TOP = "Entrar para reservar";

/* O que a pílula e o resumo dizem para cada recusa. */
const REFUSALS: Record<Refusal, { pill: HoldText; label: string; text: string }> = {
  unavailable: {
    pill: { top: "Não foi possível", big: "Escolha outras datas" },
    label: "Indisponível",
    text: "Não há suíte livre nessas datas.",
  },
  error: {
    pill: { top: "Não foi possível", big: "Tente de novo" },
    label: "Não foi possível",
    text: "Tente de novo em instantes.",
  },
};

/* "1 noite", "3 noites": o número com a palavra no singular ou no plural. */
function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/* Uma estadia com a sua chave: a pílula nasce de novo quando a chave muda. */
type Visible = { key: string; chosen: Chosen };

/*
 * A pílula que não pode sumir: a que envia, e a que reservou uma estadia que
 * a pessoa já trocou. doneFor é a estadia da tela quando o 201 chegou;
 * trocar de novo devolve a pílula da estadia nova.
 */
type Pinned = Visible & { doneFor?: string };

/*
 * A pílula de uma estadia. Ela nasce de novo (key) a cada estadia: trocar a
 * data depois de um sucesso permite reservar outra vez. Enquanto envia, a
 * aba a segura (onState), para a resposta chegar a quem pediu; a bandeira
 * alive só protege da página que saiu.
 */
function StayPill({
  suite,
  chosen,
  up,
  infoSlot,
  onState,
}: {
  suite: SuiteView;
  chosen: Chosen;
  up: boolean;
  infoSlot?: HTMLElement | null;
  onState: (state: HoldState) => void;
}) {
  const { guest, status } = useAuth();
  const { openAccountView } = usePanels();
  const router = useRouter();
  const tv = useTvMode();
  const [state, dispatch] = useReducer(holdReducer, "idle");
  /* O motivo da recusa fica no resumo até a pessoa tentar de novo; só a pílula volta ao repouso. */
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const alive = useRef(true);

  const nights = estimateTotal(chosen, suite.nightlyRate);
  const price = nights ? formatPrice(nights.total) : "";
  const failed = REFUSALS[refusal ?? "error"];
  const restTop = !tv ? REST_TOP : status === "ready" && !guest ? SIGN_IN_TOP : TV_REST_TOP;

  const full = {
    sending: { top: "Reservando a suíte", big: "Um instante…", icon: "•" },
    done: { top: "Reserva solicitada", big: "Ver em Minhas reservas", icon: "›" },
    failed: { ...failed.pill, icon: "!" },
  };
  const shown = state === "sending" || state === "done" || state === "failed" ? full[state] : null;

  const info = (
    <p className={styles.info} aria-live="polite">
      {refusal ? (
        <>
          <span className={styles.label}>{failed.label}</span>
          <span className={styles.text}>{failed.text}</span>
        </>
      ) : (
        <>
          {state === "done" && <span className={styles.announce}>Reserva solicitada.</span>}
          <span className={styles.label}>Sua estadia</span>
          <span className={styles.text}>
            {plural(nights?.nights ?? 0, "noite", "noites")} · {plural(chosen.guests, "hóspede", "hóspedes")}
          </span>
        </>
      )}
    </p>
  );

  /* Num lugar de fora, o resumo só fica enquanto a aba está em cima; descendo, o pé volta ao aviso. */
  const placedInfo = infoSlot === undefined ? info : up && infoSlot ? createPortal(info, infoSlot) : null;

  /* A montagem religa a bandeira: no StrictMode o React desmonta e monta de novo, e só a limpeza a deixaria em false. */
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (state !== "failed") return;
    const timer = setTimeout(() => dispatch("reset"), FAILED_MS);
    return () => clearTimeout(timer);
  }, [state]);

  /* Conta à aba cada troca de estado (só a troca: a função nasce de novo a cada render). */
  useEffect(() => {
    onState(state);
  }, [state]);

  /*
   * Sem login, o primeiro toque abre o entrar; com a sessão ainda carregando,
   * nada. Começar de novo é tentar de novo: o motivo da recusa sai.
   */
  function canStart(): boolean {
    if (status === "ready" && !guest) openAccountView("signIn");
    if (guest) setRefusal(null);
    return Boolean(guest);
  }

  async function send(): Promise<void> {
    const result = await createBooking({ code: suite.code, ...chosen });
    if (!alive.current) return;

    if (result.ok) {
      dispatch("accepted");
      return;
    }

    if (result.reason === "signedOut") {
      dispatch("reset");
      openAccountView("signIn");
      return;
    }

    setRefusal(result.reason);
    dispatch("refused");
    navigator.vibrate?.([60, 40, 60]);
  }

  /*
   * Aceita, a pílula leva às reservas, atrás da cortina; na prévia da TV
   * (#tv), a página continua em TV.
   */
  function openMyBookings(): void {
    const preview = window.location.hash === PREVIEW_HASH ? PREVIEW_HASH : "";
    const href = `${PAGES.myBookings}${preview}`;
    if (!curtainTo(href, pageLabel(href), router.push)) router.push(href);
  }

  return (
    <div className={styles.content} data-state={state}>
      {placedInfo}

      <HoldButton
        state={state}
        dispatch={dispatch}
        rest={{ top: restTop, big: price }}
        full={shown ?? { top: restTop, big: price }}
        icon={shown?.icon ?? "›"}
        canStart={canStart}
        onFilled={send}
        onDone={openMyBookings}
      />
    </div>
  );
}

/*
 * A aba de reserva: mora atrás da cápsula e só sobe quando a estadia vale
 * (canBook, a única regra). Antes disso ela fica escondida e inert, sem um
 * botão morto na tela. Apagar uma data a faz descer de novo.
 */
export default function BookingTab({ suite, stay, today, infoSlot }: BookingTabProps) {
  const valid = canBook(stay, suite.capacity, today);
  const chosen = valid && stay.checkIn && stay.checkOut ? { ...stay, checkIn: stay.checkIn, checkOut: stay.checkOut } : null;
  const key = chosen ? `${suite.code}|${chosen.checkIn}|${chosen.checkOut}|${chosen.guests}` : "none";
  const [last, setLast] = useState<Visible | null>(chosen && { key, chosen });
  const [pinned, setPinned] = useState<Pinned | null>(null);

  /* Descendo, a aba guarda a última estadia, para o texto não sumir no meio da animação. */
  if (chosen && last?.key !== key) setLast({ key, chosen });

  /*
   * Trocar as datas ou os hóspedes enquanto o pedido vai não troca a pílula:
   * o 201 tem de chegar a ela, senão a reserva ficaria pendente sem ninguém
   * saber. Aceita a estadia antiga, a pílula verde fica até a próxima troca.
   */
  if (pinned?.doneFor !== undefined && pinned.doneFor !== key) setPinned(null);
  const visible = pinned ?? (chosen ? { key, chosen } : last);
  const up = valid || pinned !== null;

  function handleState(self: Visible, state: HoldState): void {
    if (state === "sending") setPinned(self);
    else if (state === "done") setPinned((pin) => (pin?.key === self.key && pin.key !== key ? { ...pin, doneFor: key } : null));
    else setPinned((pin) => (pin?.key === self.key ? null : pin));
  }

  return (
    <div className={styles.root} data-up={up || undefined} data-theme-piece="" inert={!up}>
      {visible && (
        <StayPill
          key={visible.key}
          suite={suite}
          chosen={visible.chosen}
          up={up}
          infoSlot={infoSlot}
          onState={(state) => handleState(visible, state)}
        />
      )}
    </div>
  );
}
