import { describe, expect, it } from "vitest";
import { requestTvBooking, takeTvBookingRequest, tvHomeHref } from "./tv-booking-request";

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
});
