import { useCallback, useState } from "react";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { clampGuests, resolveSuite, type Stay } from "./booking-state";

/* A estadia começa sem datas: a página nunca escolhe dias pela pessoa. */
const START: Stay = { checkIn: null, checkOut: null, guests: 2 };

const NO_SUITES: readonly SuiteView[] = [];

export type BookingState = {
  /* null enquanto o catálogo não chegou (ou veio vazio). */
  suite: SuiteView | null;
  suites: readonly SuiteView[];
  /* Os hóspedes já vêm limitados pela capacidade da suíte. */
  stay: Stay;
  photo: number;
  onPhoto: (index: number) => void;
  /* Um código que não está no catálogo não muda nada. */
  onSuite: (code: string) => void;
  onStay: (stay: Stay) => void;
};

/*
 * A regra da estadia num lugar só, para a página da suíte (computador e
 * celular) e para o modo reserva da TV. As datas e os hóspedes sobrevivem à
 * troca de suíte; a foto volta à primeira. Quem usa decide o resto (o
 * BookingMain põe a suíte no endereço; a TV não mexe nele).
 */
export function useBookingState(
  suites: readonly SuiteView[] | null,
  initialCode: string | null,
): BookingState {
  const [code, setCode] = useState(initialCode);
  const [stay, setStay] = useState<Stay>(START);
  const [photo, setPhoto] = useState(0);

  const list = suites ?? NO_SUITES;
  const suite = resolveSuite(list, code);
  const guests = suite ? clampGuests(stay.guests, suite.capacity) : stay.guests;

  const onSuite = useCallback(
    (next: string) => {
      const target = list.find((item) => item.code === next);
      if (!target) return;

      setCode(next);
      setStay((current) => ({ ...current, guests: clampGuests(current.guests, target.capacity) }));
      setPhoto(0);
    },
    [list],
  );

  return {
    suite,
    suites: list,
    stay: guests === stay.guests ? stay : { ...stay, guests },
    photo,
    onPhoto: setPhoto,
    onSuite,
    onStay: setStay,
  };
}
