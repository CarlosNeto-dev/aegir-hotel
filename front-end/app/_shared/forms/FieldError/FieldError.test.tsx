// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import FieldError from "./FieldError";

afterEach(cleanup);

describe("FieldError", () => {
  it("é um alerta com o id que o campo aponta", () => {
    render(
      <>
        <input aria-describedby="campo-erro" aria-label="E-mail" />
        <FieldError id="campo-erro">Informe o e-mail.</FieldError>
      </>,
    );

    const alert = screen.getByRole("alert");
    expect(alert.id).toBe("campo-erro");
    expect(alert.textContent).toBe("Informe o e-mail.");
    expect(screen.getByRole("textbox", { name: "E-mail" }).getAttribute("aria-describedby")).toBe(alert.id);
  });
});
