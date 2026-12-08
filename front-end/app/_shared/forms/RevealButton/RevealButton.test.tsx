// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RevealButton from "./RevealButton";

afterEach(cleanup);

describe("RevealButton", () => {
  it("tem um nome fixo com o que mostra; o estado é o aria-pressed", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<RevealButton pressed={false} onToggle={onToggle} subject="senha atual" />);

    const button = screen.getByRole("button", { name: "Mostrar senha atual" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.getAttribute("type")).toBe("button");

    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<RevealButton pressed onToggle={onToggle} subject="senha atual" />);
    expect(screen.getByRole("button", { name: "Mostrar senha atual" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("sem o que mostrar, o nome é só Mostrar", () => {
    render(<RevealButton pressed={false} onToggle={vi.fn()} />);
    screen.getByRole("button", { name: "Mostrar" });
  });
});
