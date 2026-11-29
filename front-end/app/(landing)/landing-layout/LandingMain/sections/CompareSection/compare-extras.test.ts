import { describe, expect, it } from "vitest";
import { SUITES } from "@/app/_shared/lib/data/places";
import { extrasFor, MISSING, SUITE_EXTRAS } from "./compare-extras";

describe("compare-extras", () => {
  it.each(SUITES.map((suite) => [suite.id]))(
    "a suíte %s tem os extras da comparação",
    (id) => {
      expect(SUITE_EXTRAS[id]).toBeDefined();
    },
  );

  it("uma suíte sem entrada mostra traços, sem lançar erro", () => {
    expect(extrasFor("nao-existe")).toEqual({ bath: MISSING, outside: MISSING });
  });
});
