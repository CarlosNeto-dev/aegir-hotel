// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AccountField from "./AccountField";

afterEach(cleanup);

describe("AccountField: o Mostrar da senha", () => {
  it("tem um nome fixo, que diz de qual campo é; o estado mora só no aria-pressed", () => {
    render(<AccountField name="password" label="Senha" type="password" autoComplete="current-password" />);
    const input = screen.getByLabelText("Senha", { selector: "input" }) as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "Mostrar senha" });

    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(input.type).toBe("password");

    fireEvent.click(toggle);

    expect(screen.getByRole("button", { name: "Mostrar senha" })).toBe(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(input.type).toBe("text");
  });

  it("um campo que não é senha não tem o botão", () => {
    render(<AccountField name="email" label="E-mail" type="email" autoComplete="email" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
