// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { fetchTypes, path } = vi.hoisted(() => ({ fetchTypes: vi.fn(), path: { current: "/acomodacoes" } }));

vi.mock("@/app/_shared/lib/api/endpoints/accommodations", () => ({ fetchAccommodationTypes: fetchTypes }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current }));

import CatalogProvider from "./CatalogProvider";
import { useCatalog } from "./useCatalog";

/* Dois leitores do mesmo catálogo, como o header e a página da suíte. */
function Reader({ name }: { name: string }) {
  const { data, loading, retry } = useCatalog();
  return (
    <button type="button" onClick={retry}>
      {`${name}: ${loading ? "carregando" : (data?.map((type) => type.name).join(",") ?? "nada")}`}
    </button>
  );
}

afterEach(() => {
  cleanup();
  fetchTypes.mockReset();
  path.current = "/acomodacoes";
});

describe("CatalogProvider", () => {
  it("a página e o header leem uma busca só, e o tentar de novo atualiza os dois", async () => {
    fetchTypes.mockResolvedValue([{ name: "Duna" }]);
    render(
      <CatalogProvider onlyUnder="/acomodacoes">
        <Reader name="header" />
        <Reader name="página" />
      </CatalogProvider>,
    );

    await screen.findByText("header: Duna");
    screen.getByText("página: Duna");
    expect(fetchTypes).toHaveBeenCalledTimes(1);

    fetchTypes.mockResolvedValue([{ name: "Falésia" }]);
    await act(async () => screen.getByText("página: Duna").click());
    await waitFor(() => screen.getByText("header: Falésia"));
    expect(fetchTypes).toHaveBeenCalledTimes(2);
  });

  it("fora das rotas pedidas, não busca", () => {
    path.current = "/minhas-reservas";
    render(
      <CatalogProvider onlyUnder="/acomodacoes">
        <Reader name="header" />
      </CatalogProvider>,
    );

    screen.getByText("header: nada");
    expect(fetchTypes).not.toHaveBeenCalled();
  });

  it("fora do provider, useCatalog é erro de montagem", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Reader name="solto" />)).toThrow("useCatalog precisa estar dentro do CatalogProvider");
  });
});
