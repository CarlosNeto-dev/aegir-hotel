// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import StaysBlock from "./StaysBlock";

const FALESIA: Booking = {
  id: "falesia-1",
  status: "CONFIRMADA",
  checkIn: "2026-12-18",
  checkOut: "2026-12-24",
  guests: 2,
  nightlyRate: 8700,
  total: 52200,
  accommodation: {
    code: "suite-falesia",
    name: "Suíte Falésia",
    photoUrl: "/photos/suite-falesia.webp",
  },
};

afterEach(cleanup);

describe("StaysBlock", () => {
  /*
   * O sizes diz ao navegador qual largura pedir. Ele tem de bater com o
   * StaysBlock.module.scss (10rem em wide-or-tv), senão uma tela de 2560px
   * baixa uma foto maior do que a que aparece.
   */
  it("pede a foto da pilha com a largura que o CSS usa", () => {
    const { container } = render(
      <StaysBlock
        recent={{ bookings: [FALESIA], more: false }}
        nextId={null}
        onOpen={() => {}}
        onExplore={() => {}}
      />,
    );

    const photo = container.querySelector("img");

    expect(photo?.getAttribute("sizes")).toBe("(min-width: 2560px) 10rem, 8rem");
  });
});
