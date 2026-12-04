import { describe, expect, it } from "vitest";
import { readRecoveryToken } from "./reset-password-utils";

describe("readRecoveryToken", () => {
  it("lê o token do fragmento e decodifica o valor", () => {
    expect(readRecoveryToken("#token=token%2Dteste&next=1")).toBe(
      "token-teste",
    );
  });

  it("devolve null quando o fragmento não contém token", () => {
    expect(readRecoveryToken("#secao")).toBeNull();
    expect(readRecoveryToken("#token=")).toBeNull();
  });
});
