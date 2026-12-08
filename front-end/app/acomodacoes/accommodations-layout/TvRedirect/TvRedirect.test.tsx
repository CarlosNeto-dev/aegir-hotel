// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

import { takeTvBookingRequest } from "@/app/_shared/lib/device/tv-booking-request";
import TvRedirect from "./TvRedirect";

afterEach(() => {
  cleanup();
  replace.mockReset();
  window.location.hash = "";
});

describe("TvRedirect", () => {
  it("grava o pedido e troca para a landing", () => {
    window.location.hash = "#tv";

    render(<TvRedirect code="villa-enseada" />);

    expect(takeTvBookingRequest()).toEqual({ code: "villa-enseada" });
    expect(replace).toHaveBeenCalledWith("/#tv");
  });

  it("fora da prévia, troca para a landing sem hash", () => {
    render(<TvRedirect code={null} />);

    expect(takeTvBookingRequest()).toEqual({ code: null });
    expect(replace).toHaveBeenCalledWith("/");
  });
});
