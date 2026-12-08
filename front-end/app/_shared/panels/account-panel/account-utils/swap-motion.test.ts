import { describe, expect, it } from "vitest";
import { originIn } from "./swap-motion";

describe("originIn", () => {
  it("põe a origem no ponto clicado, nas coordenadas da caixa", () => {
    expect(originIn({ left: 100, top: 200 }, { x: 250, y: 260 })).toBe("150px 60px");
  });

  it("aceita um ponto fora da caixa (o botão acima da escolha)", () => {
    expect(originIn({ left: 100, top: 200 }, { x: 250, y: 120.4 })).toBe("150px -80px");
  });
});
