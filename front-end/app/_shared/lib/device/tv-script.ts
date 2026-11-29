import {
  keysOnly,
  PREVIEW_HASH,
  TV_USER_AGENT_MARKERS,
  userAgentSaysTv,
} from "./tv-detect";

/*
 * O script do <head> que marca o <html> com data-tv antes da primeira
 * pintura, para o CSS da TV (o mixin on-tv) valer já no primeiro quadro e em
 * todas as páginas, e não só na landing depois da hidratação.
 *
 * - O aparelho é decidido uma vez, ao carregar, com as mesmas duas pistas do
 *   isTvDevice (pointer-kind.ts, que usa as regras de tv-detect.ts). Igual
 *   ao "remote" travado da store do usePointerKind.
 * - O #tv acompanha o hashchange durante a visita inteira: a navegação do App
 *   Router não recarrega o documento, então o <html> e este ouvinte ficam.
 * - O React nunca escreve data-tv: o useTvMode começa em false e apagaria a
 *   marca até hidratar, e a tela piscaria.
 *
 * A parte fixa abaixo é uma string: nenhum compilador mexe nela, então usa
 * só JavaScript antigo (var, function, setAttribute, sem ?. nem ??), que as
 * TVs velhas entendem. As duas funções chegam por .toString(), como no
 * settingsScript, e por isso também são escritas em JavaScript antigo.
 *
 * A detecção tem o seu próprio try: se o matchMedia falhar, o aparelho conta
 * como não-TV, mas o #tv continua funcionando.
 */
export const tvScript = `(function(saysTv,keysOnly,markers,hash){try{var root=document.documentElement;var device=false;try{device=saysTv(navigator.userAgent,markers)||keysOnly(navigator.maxTouchPoints,function(){return window.matchMedia("(pointer: none)").matches})}catch(e){}var sync=function(){if(device||location.hash===hash){root.setAttribute("data-tv","")}else{root.removeAttribute("data-tv")}};sync();window.addEventListener("hashchange",sync)}catch(e){}})(${userAgentSaysTv.toString()},${keysOnly.toString()},${JSON.stringify(TV_USER_AGENT_MARKERS)},${JSON.stringify(PREVIEW_HASH)})`;
