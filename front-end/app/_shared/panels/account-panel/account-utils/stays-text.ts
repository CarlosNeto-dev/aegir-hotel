import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import { shortRange } from "@/app/_shared/booking/booking-utils/next-stay";
import { plural } from "@/app/_shared/lib/data/number-words";

/* O texto do bloco "Minhas reservas": número, a última reserva e a pilha. */
export type StaysText = {
  count: string;
  noun: string;
  lastId: string;
  lastTitle: string;
  lastDetail: string;
  photos: { code: string; src: string }[];
  /* As suítes da pilha numa frase: "A, B e C". */
  suites: string;
};

/* Quantas fotos a pilha do bloco mostra. */
const STACK_SIZE = 3;

/* "A", "A e B", "A, B e C". */
function joinNames(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

/*
 * A API não manda o total de reservas, só a página e o cursor da
 * seguinte. Com cursor, a conta passou do que veio (50) e o número vira
 * "50+" em vez de inventar um total. A lista vem da mais recente para a
 * mais antiga, então a primeira é "a última". A pilha tem uma foto por
 * suíte: três reservas da mesma suíte seriam três fotos iguais.
 */
export function staysText(bookings: Booking[], more: boolean): StaysText | null {
  const [last] = bookings;
  if (!last) return null;

  const total = bookings.length;
  const guests = plural(last.guests, "hóspede", "hóspedes");

  const photos: StaysText["photos"] = [];
  const names: string[] = [];
  for (const { accommodation } of bookings) {
    if (photos.length === STACK_SIZE) break;
    if (photos.some((photo) => photo.code === accommodation.code)) continue;
    photos.push({ code: accommodation.code, src: accommodation.photoUrl });
    names.push(accommodation.name);
  }

  return {
    count: more ? `${total}+` : String(total),
    noun: total === 1 && !more ? "reserva" : "reservas",
    lastId: last.id,
    lastTitle: last.accommodation.name,
    lastDetail: `${shortRange(last.checkIn, last.checkOut)} · ${guests}`,
    photos,
    suites: joinNames(names),
  };
}
