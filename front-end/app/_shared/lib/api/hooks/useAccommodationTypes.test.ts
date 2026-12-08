// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { fetchTypes } = vi.hoisted(() => ({ fetchTypes: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/accommodations", () => ({
  fetchAccommodationTypes: fetchTypes,
}));

import { useAccommodationTypes } from "./useAccommodationTypes";

const TYPE = {
  id: "1",
  code: "suite-duna",
  name: "Suíte Duna",
  description: "",
  capacity: 2,
  nightlyRate: 1280,
  photoUrl: "/photos/suite-dune.webp",
  amenities: [],
};

afterEach(() => {
  cleanup();
  fetchTypes.mockReset();
});

describe("useAccommodationTypes", () => {
  it("começa carregando e depois entrega os dados", async () => {
    fetchTypes.mockResolvedValue([TYPE]);

    const { result } = renderHook(() => useAccommodationTypes());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual([TYPE]);
    expect(result.current.error).toBe(false);
  });

  it("marca erro quando a busca falha", async () => {
    fetchTypes.mockRejectedValue(new Error("rede"));

    const { result } = renderHook(() => useAccommodationTypes());

    await waitFor(() => expect(result.current.error).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("retry busca de novo e sai do erro", async () => {
    fetchTypes.mockRejectedValueOnce(new Error("rede")).mockResolvedValueOnce([TYPE]);

    const { result } = renderHook(() => useAccommodationTypes());
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data).toEqual([TYPE]));
    expect(result.current.error).toBe(false);
    expect(fetchTypes).toHaveBeenCalledTimes(2);
  });
});

describe("useAccommodationTypes desligado", () => {
  it("não busca nem diz carregando; ligado, busca", async () => {
    fetchTypes.mockResolvedValue([TYPE]);

    const { result, rerender } = renderHook(({ enabled }) => useAccommodationTypes(enabled), {
      initialProps: { enabled: false },
    });
    expect(result.current).toMatchObject({ data: null, error: false, loading: false });
    expect(fetchTypes).not.toHaveBeenCalled();

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.data).toEqual([TYPE]));
    expect(fetchTypes).toHaveBeenCalledTimes(1);
  });
});
