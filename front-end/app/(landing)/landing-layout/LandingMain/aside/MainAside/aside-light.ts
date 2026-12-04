import { clamp } from "@/app/_shared/lib/scroll-frame";

/* Até onde a linha do aside está preenchida: a seção da linha de leitura e a posição no fio (0 na 1ª parada, 1 na última). */
export type AsideLight = { index: number; at: number };

/*
 * As paradas ficam espalhadas por igual, da primeira à última. A linha chega
 * à parada de uma seção quando a seção começa e anda até a próxima na
 * proporção do que já foi lido. Na última seção ela já está na última
 * parada, então no topo da página fica na 1ª e no fim na última.
 * `tops` são os topos das seções (null quando ainda não existem), `line` é a
 * linha de leitura e `end` é onde ela chega no fim da rolagem.
 */
export function lightAt(tops: readonly (number | null)[], line: number, end: number): AsideLight {
  let index = 0;
  tops.forEach((top, at) => {
    if (top !== null && top <= line) index = at;
  });

  const last = tops.length - 1;
  if (last <= 0 || index >= last) return { index, at: last <= 0 ? 0 : 1 };

  const start = tops[index] ?? 0;
  const next = tops.slice(index + 1).find((top): top is number => top !== null && top > start) ?? end;
  const part = next > start ? clamp((line - start) / (next - start)) : 0;

  return { index, at: (index + part) / last };
}
