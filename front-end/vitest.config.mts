import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/*
 * Configuração dos testes do front-end.
 *
 * O alias "@" repete o "paths" do tsconfig.json ("@/*" aponta para a raiz de
 * front-end/), porque o Vite não lê o tsconfig. O ambiente padrão é o Node:
 * um teste que precisa de DOM declara "// @vitest-environment jsdom" na
 * primeira linha. Os testes ficam ao lado do arquivo testado (foo.test.ts) e
 * importam describe/it/expect de "vitest", sem globais. Os stubs e os
 * espiões são desfeitos sozinhos depois de cada teste (unstubGlobals e
 * restoreMocks). O polling existe porque o bind mount do Docker no Windows
 * não avisa quando um arquivo muda.
 */
export default defineConfig({
  oxc: {
    jsx: "react-jsx",
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  server: {
    watch: { usePolling: true },
  },
  test: {
    environment: "node",
    include: ["app/**/*.test.{ts,tsx}"],
    css: false,
    unstubGlobals: true,
    restoreMocks: true,
  },
});
