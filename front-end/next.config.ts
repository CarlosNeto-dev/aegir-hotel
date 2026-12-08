import path from "node:path";
import type { NextConfig } from "next";
import { PHOTO_QUALITY } from "./app/_shared/lib/photo-quality";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Só WebP: num servidor pequeno, codificar AVIF é lento e segura a primeira visita a cada
    // tamanho. O WebP sai uns 20% mais pesado para quem visita, e muito mais rápido para o servidor.
    formats: ["image/webp"],
    // As fotos de public/ não mudam sem mudar de nome, então a versão otimizada vale 30 dias
    // (o padrão, 60 s, fazia o servidor refazê-la o tempo todo).
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Só as qualidades dos níveis de "Gráficos" (Leve, Médio, Pesado); outra resposta é 400.
    qualities: Object.values(PHOTO_QUALITY),
  },
  sassOptions: {
    includePaths: [path.join(process.cwd(), "app/_styles")],
    silenceDeprecations: ["legacy-js-api"],
  },
  // O endereço da página não vai para outros sites no Referer: o link do PIX traz o token
  // (a credencial do pagamento) no ?token=, e dentro do próprio site ele continua indo.
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Referrer-Policy", value: "same-origin" }] },
    ];
  },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];

    const apiUrl = process.env.API_URL ?? "http://localhost:8000";
    return [
      { source: "/api/:path*", destination: `${apiUrl}/api/:path*` },
    ];
  },
};

export default nextConfig;
