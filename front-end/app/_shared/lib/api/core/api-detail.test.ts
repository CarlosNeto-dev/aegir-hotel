import { describe, expect, it } from "vitest";
import { apiDetail } from "./api-detail";

describe("apiDetail", () => {
  it("usa a frase da API quando o detail é texto", () => {
    expect(apiDetail({ detail: "Reserva já cancelada." }, "Tente de novo.")).toBe("Reserva já cancelada.");
  });

  it("cai na frase da tela sem corpo, sem detail ou com a lista do 422", () => {
    expect(apiDetail(undefined, "Tente de novo.")).toBe("Tente de novo.");
    expect(apiDetail(null, "Tente de novo.")).toBe("Tente de novo.");
    expect(apiDetail({}, "Tente de novo.")).toBe("Tente de novo.");
    expect(apiDetail({ detail: [{ loc: ["body"], msg: "x" }] }, "Tente de novo.")).toBe("Tente de novo.");
  });
});
