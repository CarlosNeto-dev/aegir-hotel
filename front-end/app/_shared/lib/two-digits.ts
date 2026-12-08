/*
 * Um número sempre com dois dígitos (01, 02...): os contadores ("07 / 30"),
 * os números das seções e dos lugares, e o mês e o dia de AAAA-MM-DD.
 */
export function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
