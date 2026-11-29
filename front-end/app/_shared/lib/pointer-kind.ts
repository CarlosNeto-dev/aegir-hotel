"use client";

import { useEffect, useState } from "react";

/*
 * Que tipo de entrada a pessoa usa: "mouse" (computador), "touch" (celular
 * ou tablet) ou "remote" (TV com controle). Quem lê: useTvMode (troca da
 * landing e Ajustes), ScrollCue e SettingsPanel.
 *
 * "remote" é decidido uma vez, ao carregar, e vale a visita inteira: assim
 * a landing nunca troca de ou para o coverflow da TV no meio do uso (WCAG
 * 2.2, SC 3.2.5). Já "mouse" e "touch" seguem o aparelho e podem alternar.
 */
export type PointerKind = "mouse" | "touch" | "remote";

/*
 * Pedaços do user agent que só TVs costumam mandar. A comparação é feita em
 * minúsculas (userAgentSaysTv converte o user agent antes), por isso estão
 * todos escritos assim. O "tizen" ficou de fora de propósito: o sistema Tizen
 * também roda nos relógios Galaxy Watch, e a TV Samsung já se identifica por
 * "smart-tv". No Fire TV, o "; " antes de "aft" faz casar só o começo do código
 * do modelo (AFTMM, AFTKA...), e não palavras como "after".
 */
const TV_USER_AGENT_MARKERS: readonly string[] = [
  // Genéricos: o padrão HbbTV, o termo "smart tv" e o navegador Opera TV
  "hbbtv", "smarttv", "smart tv", "opera tv",

  // Samsung: o navegador da TV se apresenta como "SMART-TV"
  "smart-tv",

  // LG: os sistemas webOS e NetCast
  "web0s", "netcast",

  // Google: os sistemas Android TV e Google TV
  "android tv", "googletv",

  // Sony: a linha de TVs Bravia
  "bravia",

  // Xiaomi: as linhas de aparelhos Mi TV e Mi Box
  "mitv", "mibox",

  // Amazon Fire TV: o começo do código de modelo (AFTMM, AFTKA...)
  "; aft",

  // Chromecast: o aparelho se apresenta como "CrKey"
  "crkey",

  // Firefox OS: o sistema das TVs que rodavam Firefox
  "tv; rv:",
];

/*
 * O aparelho é uma TV? Sim se o user agent traz um marcador da lista acima
 * ou se só existe o controle de setas (keysOnly). A largura da tela não
 * entra: a TV costuma ter menos pixels CSS que um monitor grande. Só chame
 * no navegador (useEffect ou evento): no servidor não há aparelho, e a
 * resposta não bateria com a do navegador na hidratação.
 */
export function isTvDevice(): boolean {
  return userAgentSaysTv() || keysOnly();
}

/*
 * A pista forte: o próprio aparelho diz o nome no user agent ("Web0S",
 * "Bravia"...). Ela não muda durante a visita.
 */
function userAgentSaysTv(): boolean {
  const lowerUserAgent = navigator.userAgent.toLowerCase();

  return TV_USER_AGENT_MARKERS.some(
    (marker) => lowerUserAgent.includes(marker)
  );
}

/*
 * A pista fraca: a tela não aceita toque e não há ponteiro principal, só as
 * setas do controle. O "(pointer: none)" olha só o ponteiro principal, o que o
 * navegador escolhe como entrada primária; o "any-pointer" olharia todos.
 * Limitação conhecida: um PC sem mouse também cai aqui.
 */
function keysOnly(): boolean {
  return navigator.maxTouchPoints === 0 &&
    window.matchMedia("(pointer: none)").matches;
}

/*
 * O palpite inicial, antes de qualquer toque ou mouse. A ordem importa,
 * porque o primeiro "return" vence: TV (isTvDevice); toque (tela com pontos
 * de toque e algum ponteiro "coarse"); sem hover (também toque); senão,
 * mouse. Pode errar, e o hook corrige no primeiro evento de verdade.
 */
function guessKind(): PointerKind {
  if (isTvDevice()) return "remote";

  const coarse =
    window.matchMedia("(pointer: coarse)").matches ||
    window.matchMedia("(any-pointer: coarse)").matches;

  if (navigator.maxTouchPoints > 0 && coarse) return "touch";

  if (window.matchMedia("(hover: none)").matches) return "touch";

  return "mouse";
}

/*
 * Devolve o tipo de entrada atual. Começa em "mouse" porque o servidor não
 * tem aparelho para ler; o efeito troca pelo palpite do guessKind logo
 * depois da hidratação. O CSS sozinho erra: o Samsung com S Pen diz
 * "pointer: fine" e passaria por computador. Por isso o primeiro pointerdown
 * ou pointermove de verdade confirma ou corrige o palpite, e os seguintes
 * continuam valendo (mouse e toque alternam). Se o palpite foi "remote",
 * nenhum evento muda ele (lockedRemote).
 */
export function usePointerKind(): PointerKind {
  const [kind, setKind] = useState<PointerKind>("mouse");

  useEffect(() => {
    let current = guessKind();
    setKind(current);

    const lockedRemote = current === "remote";

    const applyKind = (next: PointerKind) => {
      if (lockedRemote) return;
      if (next === current) return;
      current = next;
      setKind(next);
    };

    const onPointer = (event: PointerEvent) => {
      const touchLike =
        event.pointerType === "touch" || event.pointerType === "pen";

      if (event.pointerType === "mouse") applyKind("mouse");
      else if (touchLike) applyKind("touch");
    };

    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return kind;
}
