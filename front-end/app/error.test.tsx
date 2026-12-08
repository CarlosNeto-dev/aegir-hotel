// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

afterEach(cleanup);

describe("ErrorPage", () => {
  it("avisa do erro, tenta de novo e oferece o início", () => {
    const reset = vi.fn();
    render(<ErrorPage error={new Error("falhou")} reset={reset} />);

    screen.getByRole("heading", { level: 1, name: "Algo deu errado" });
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Voltar ao início" }).getAttribute("href")).toBe("/");
  });

  it("não mostra a mensagem técnica do erro", () => {
    render(<ErrorPage error={new Error("TypeError: x is undefined")} reset={vi.fn()} />);
    expect(screen.queryByText(/TypeError/)).toBeNull();
  });
});
