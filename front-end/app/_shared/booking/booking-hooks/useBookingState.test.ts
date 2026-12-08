// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import { useBookingState } from "./useBookingState";

const small = { code: "a", capacity: 2 } as SuiteView;
const large = { code: "b", capacity: 4 } as SuiteView;
const suites = [small, large] as const;

afterEach(cleanup);

describe("useBookingState", () => {
  it("sem catálogo, não há suíte", () => {
    const { result } = renderHook(() => useBookingState(null, "a"));

    expect(result.current.suite).toBeNull();
    expect(result.current.suites).toEqual([]);
  });

  it("código desconhecido cai na primeira suíte", () => {
    const { result } = renderHook(() => useBookingState(suites, "x"));

    expect(result.current.suite?.code).toBe("a");
  });

  it("trocar de suíte mantém as datas e volta a foto para 0", () => {
    const { result } = renderHook(() => useBookingState(suites, "a"));

    act(() => result.current.onStay({ checkIn: "2027-01-10", checkOut: "2027-01-12", guests: 2 }));
    act(() => result.current.onPhoto(1));
    act(() => result.current.onSuite("b"));

    expect(result.current.suite?.code).toBe("b");
    expect(result.current.stay.checkIn).toBe("2027-01-10");
    expect(result.current.stay.checkOut).toBe("2027-01-12");
    expect(result.current.photo).toBe(0);
  });

  it("hóspedes respeitam a capacidade da nova suíte", () => {
    const { result } = renderHook(() => useBookingState(suites, "b"));

    act(() => result.current.onStay({ checkIn: null, checkOut: null, guests: 4 }));
    act(() => result.current.onSuite("a"));

    expect(result.current.stay.guests).toBe(2);
  });

  it("onSuite com código desconhecido não muda nada", () => {
    const { result } = renderHook(() => useBookingState(suites, "b"));

    act(() => result.current.onPhoto(1));
    act(() => result.current.onSuite("x"));

    expect(result.current.suite?.code).toBe("b");
    expect(result.current.photo).toBe(1);
  });
});
