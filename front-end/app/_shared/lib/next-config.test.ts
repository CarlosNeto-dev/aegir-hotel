import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";

/*
 * O next.config.ts fica fora de app/, onde o Vitest procura testes; este
 * arquivo confere de perto as decisões dele que não aparecem na tela.
 */
describe("next.config", () => {
  it("as fotos saem em WebP, com cache de 30 dias", () => {
    expect(nextConfig.images?.formats).toEqual(["image/webp"]);
    expect(nextConfig.images?.minimumCacheTTL).toBe(60 * 60 * 24 * 30);
  });

  it("nenhuma página manda o endereço (com um token do PIX, por exemplo) para outro site", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const all = rules.find((rule) => rule.source === "/:path*");

    expect(all?.headers).toContainEqual({ key: "Referrer-Policy", value: "same-origin" });
  });

  it("os arquivos que a config importa não usam o atalho @/", () => {
    const files = ["./photo-quality.ts", "./data/photo-paths.ts"];

    for (const file of files) {
      const source = readFileSync(new URL(file, import.meta.url), "utf8");

      expect(source).not.toMatch(/from "@\//);
    }
  });
});
