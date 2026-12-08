import path from "node:path";
import type { NextConfig } from "next";
import { PHOTO_QUALITY } from "./app/_shared/lib/photo-quality";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // AVIF primeiro: 20 a 30% menor que o WebP na mesma qualidade; o navegador sem AVIF recebe WebP.
    formats: ["image/avif", "image/webp"],
    // Só as qualidades dos níveis de "Gráficos" (Leve, Médio, Pesado); outra resposta é 400.
    qualities: Object.values(PHOTO_QUALITY),
  },
  sassOptions: {
    includePaths: [path.join(process.cwd(), "app/_styles")],
    silenceDeprecations: ["legacy-js-api"],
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
