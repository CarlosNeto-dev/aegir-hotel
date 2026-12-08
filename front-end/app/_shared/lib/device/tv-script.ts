import {
  keysOnly,
  PREVIEW_HASH,
  TV_OFF_ATTRIBUTE,
  TV_USER_AGENT_MARKERS,
  URL_CHANGE_EVENT,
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
 * - A chave "Modo TV" dos Ajustes desliga a pista do aparelho com a marca
 *   TV_OFF_ATTRIBUTE (veja tv-detect.ts) e troca o #tv; depois avisa pelo
 *   URL_CHANGE_EVENT, e o sync relê as duas coisas.
 * - O #tv acompanha o endereço durante a visita inteira: a navegação do App
 *   Router não recarrega o documento, então o <html> e estes ouvintes ficam.
 *   Três avisos: hashchange (link ou digitação), popstate (voltar/avançar) e
 *   o URL_CHANGE_EVENT, que este script dispara ao embrulhar o pushState e o
 *   replaceState (o navegador não avisa essas duas trocas).
 * - O embrulho é feito aqui, antes do Next. O Next embrulha o history depois
 *   da hidratação e chama o que encontrou, que é o nosso: a corrente fica
 *   Next -> nosso -> o do navegador, e as navegações do Next também avisam.
 * - A marca muda na hora (sync), mas o aviso sai depois (setTimeout 0): o
 *   Next chama o pushState dentro de um useInsertionEffect, e o aviso chega
 *   ao useSyncExternalStore do useTvMode, que pediria uma atualização numa
 *   fase em que o React não aceita ("useInsertionEffect must not schedule
 *   updates").
 * - A marca só é escrita quando muda: o section-nav troca o hash a cada
 *   seção rolada, e reescrever o mesmo atributo faria o navegador recalcular
 *   o estilo à toa.
 * - O React nunca escreve data-tv: o useTvMode começa em false e apagaria a
 *   marca até hidratar, e a tela piscaria.
 *
 * A parte fixa abaixo é uma string: nenhum compilador mexe nela, então usa
 * só JavaScript antigo (var, function, setAttribute, sem ?. nem ??), que as
 * TVs velhas entendem. As duas funções chegam por .toString(), como no
 * settingsScript, e por isso também são escritas em JavaScript antigo.
 *
 * Cada parte tem o seu try: se o matchMedia falhar, o aparelho conta como
 * não-TV, mas o #tv continua funcionando; se o embrulho falhar, o hashchange
 * e o popstate continuam.
 */
export const tvScript = `(function(saysTv,keysOnly,markers,hash,eventName,off){try{
var root=document.documentElement;
var device=false;
try{device=saysTv(navigator.userAgent,markers)||keysOnly(navigator.maxTouchPoints,function(){return window.matchMedia("(pointer: none)").matches})}catch(e){}
var sync=function(){var on=(device&&!root.hasAttribute(off))||location.hash===hash;if(on===root.hasAttribute("data-tv")){return}if(on){root.setAttribute("data-tv","")}else{root.removeAttribute("data-tv")}};
sync();
window.addEventListener("hashchange",sync);
window.addEventListener("popstate",sync);
window.addEventListener(eventName,sync);
try{var wrap=function(name){var original=history[name];history[name]=function(){var result=original.apply(this,arguments);sync();setTimeout(function(){try{window.dispatchEvent(new Event(eventName))}catch(e){}},0);return result}};wrap("pushState");wrap("replaceState")}catch(e){}
}catch(e){}})(${userAgentSaysTv.toString()},${keysOnly.toString()},${JSON.stringify(TV_USER_AGENT_MARKERS)},${JSON.stringify(PREVIEW_HASH)},${JSON.stringify(URL_CHANGE_EVENT)},${JSON.stringify(TV_OFF_ATTRIBUTE)})`;
