/*
 * A regra que diz "este aparelho é uma TV", numa fonte só para os dois
 * lugares que precisam dela: a store de pointer-kind.ts (JavaScript, depois da
 * hidratação) e o script do <head> que marca o <html> com data-tv antes da
 * primeira pintura (CSS, ver tv-script.ts).
 *
 * Sem "use client": o layout (Server Component) importa este arquivo para
 * montar o script. Por isso as duas funções são puras: recebem tudo por
 * parâmetro e não leem nada de fora, para o .toString() delas funcionar
 * sozinho dentro do script.
 *
 * O corpo delas é escrito em JavaScript antigo (var, for, indexOf, sem =>):
 * o .toString() devolve o texto quase como está aqui, e esse texto roda no
 * navegador de TVs de 2016, que não entende const nem arrow function. Um
 * erro de sintaxe ali não é pego por try/catch e mataria o script inteiro.
 */

/*
 * Pedaços do user agent que só TVs costumam mandar. A comparação é feita em
 * minúsculas (userAgentSaysTv converte o user agent antes), por isso estão
 * todos escritos assim. O "tizen" ficou de fora de propósito: o sistema Tizen
 * também roda nos relógios Galaxy Watch, e a TV Samsung já se identifica por
 * "smart-tv". No Fire TV, o "; " antes de "aft" faz casar só o começo do código
 * do modelo (AFTMM, AFTKA...), e não palavras como "after".
 */
export const TV_USER_AGENT_MARKERS: readonly string[] = [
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

/* O fim de endereço que mostra a versão da TV em qualquer tela. */
export const PREVIEW_HASH = "#tv";

/*
 * A marca que a chave "Modo TV" dos Ajustes põe no <html> quando a pessoa
 * desliga o modo TV numa TV de verdade: o aparelho continua sendo uma TV, mas
 * a pista dele para de valer até a página recarregar (a escolha não fica
 * salva). O #tv no endereço sempre liga, com ou sem a marca.
 */
export const TV_OFF_ATTRIBUTE = "data-tv-off";

/*
 * O evento que avisa "o endereço mudou por pushState ou replaceState", que o
 * navegador não avisa sozinho (o hashchange só vem de navegação de verdade).
 * O tv-script.ts embrulha o history para disparar este evento; ele e o
 * tv-preview.ts escutam, para a marca do CSS e o hook não se separarem.
 */
export const URL_CHANGE_EVENT = "aegir:urlchange";

/*
 * A pista forte: o próprio aparelho diz o nome no user agent ("Web0S",
 * "Bravia"...). Ela não muda durante a visita.
 */
export function userAgentSaysTv(
  userAgent: string,
  markers: readonly string[],
): boolean {
  var lowerUserAgent = userAgent.toLowerCase();

  for (var i = 0; i < markers.length; i++) {
    if (lowerUserAgent.indexOf(markers[i]) !== -1) return true;
  }

  return false;
}

/*
 * A pista fraca: a tela não aceita toque e não há ponteiro principal, só as
 * setas do controle. O "(pointer: none)" olha só o ponteiro principal, o que o
 * navegador escolhe como entrada primária; o "any-pointer" olharia todos.
 * Limitação conhecida: um PC sem mouse também cai aqui.
 *
 * O pointerNone chega como função, e não como valor, para o matchMedia só
 * rodar se o user agent não decidiu antes (o || para no primeiro true). Numa
 * TV velha sem matchMedia, a pista forte ainda responde.
 */
export function keysOnly(
  maxTouchPoints: number,
  pointerNone: () => boolean,
): boolean {
  return maxTouchPoints === 0 && pointerNone();
}
