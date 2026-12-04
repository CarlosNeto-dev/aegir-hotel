import { describe, expect, it } from "vitest";
import { lightAt } from "./aside-light";

const TOPS = [0, 1000, 1500, 3000];

describe("lightAt", () => {
  it("começa na primeira parada", () => {
    expect(lightAt(TOPS, 0, 4000)).toEqual({ index: 0, at: 0 });
  });

  it("anda até a próxima parada na proporção do que já foi lido", () => {
    expect(lightAt(TOPS, 500, 4000).at).toBeCloseTo(0.5 / 3);
    expect(lightAt(TOPS, 1250, 4000)).toEqual({ index: 1, at: 0.5 });
  });

  it("chega à parada de uma seção quando ela começa", () => {
    expect(lightAt(TOPS, 1500, 4000)).toEqual({ index: 2, at: 2 / 3 });
  });

  it("fica na última parada durante toda a última seção", () => {
    expect(lightAt(TOPS, 3000, 4000)).toEqual({ index: 3, at: 1 });
    expect(lightAt(TOPS, 9000, 4000)).toEqual({ index: 3, at: 1 });
  });

  it("pula as seções que ainda não existem", () => {
    expect(lightAt([0, null, 2000], 1000, 3000)).toEqual({ index: 0, at: 0.25 });
  });
});
