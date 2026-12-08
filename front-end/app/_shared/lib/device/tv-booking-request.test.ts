import { describe, expect, it } from "vitest";
import { keepTvPreview, requestTvBooking, takeTvBookingRequest, tvHomeHref } from "./tv-booking-request";

describe("pedido de reserva da TV", () => {
  it("o pedido é lido uma vez só", () => {
    requestTvBooking({ code: "a" });

    expect(takeTvBookingRequest()).toEqual({ code: "a" });
    expect(takeTvBookingRequest()).toBeNull();
  });

  it("o último pedido vale", () => {
    requestTvBooking({ code: "a" });
    requestTvBooking({ code: null });

    expect(takeTvBookingRequest()).toEqual({ code: null });
  });

  it("tvHomeHref mantém a prévia", () => {
    expect(tvHomeHref("#tv")).toBe("/#tv");
    expect(tvHomeHref("")).toBe("/");
    expect(tvHomeHref("#villa")).toBe("/");
  });

  it("keepTvPreview leva o #tv para a próxima página, no lugar do #seção", () => {
    expect(keepTvPreview("/", "#tv")).toBe("/#tv");
    expect(keepTvPreview("/dados-da-conta", "#tv")).toBe("/dados-da-conta#tv");
    expect(keepTvPreview("/#abertura", "#tv")).toBe("/#tv");
    expect(keepTvPreview("/acomodacoes#villa-enseada", "#tv")).toBe("/acomodacoes#tv");
  });

  it("keepTvPreview não mexe no endereço sem a prévia", () => {
    expect(keepTvPreview("/dados-da-conta", "")).toBe("/dados-da-conta");
    expect(keepTvPreview("/#abertura", "#ilha")).toBe("/#abertura");
  });
});
