/*
 * Um número sempre com dois dígitos (01, 02...), como a landing numera os
 * lugares da jornada e as paradas do aside.
 */
export function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
