// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useLinkToken } from "./useLinkToken";

const KEY = "aegir:teste-token";

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("useLinkToken", () => {
  it("lê o token do fragmento, tira o fragmento do endereço e mantém a busca", () => {
    window.history.replaceState(null, "", "/pagina?origem=email#token=abc.123");
    const { result } = renderHook(() => useLinkToken(KEY));

    expect(result.current).toBe("abc.123");
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?origem=email");
  });

  it("um reload sem o fragmento reaproveita o token guardado na aba", () => {
    window.history.replaceState(null, "", "/pagina#token=abc.123");
    renderHook(() => useLinkToken(KEY)).unmount();

    const { result } = renderHook(() => useLinkToken(KEY));
    expect(result.current).toBe("abc.123");
  });

  it("um link novo substitui o guardado", () => {
    window.sessionStorage.setItem(KEY, "velho");
    window.history.replaceState(null, "", "/pagina#token=novo");

    const { result } = renderHook(() => useLinkToken(KEY));
    expect(result.current).toBe("novo");
  });

  it("sem fragmento e sem nada guardado, null", () => {
    window.history.replaceState(null, "", "/pagina");
    const { result } = renderHook(() => useLinkToken(KEY));
    expect(result.current).toBeNull();
  });

  it("no Strict Mode (efeito duas vezes) continua com o token do link", () => {
    window.history.replaceState(null, "", "/pagina#token=abc.123");
    const { result } = renderHook(() => useLinkToken(KEY), { wrapper: StrictMode });
    expect(result.current).toBe("abc.123");
  });
});
