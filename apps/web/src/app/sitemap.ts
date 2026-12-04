import type { MetadataRoute } from "next";
import { loadWebEnv } from "@/lib/env";

// Sitemap estático (LP-07): home e catálogo de presentes (LP-15). Base absoluta vem de
// SITE_URL (mesma env do metadataBase) — trocar para o domínio real no LP-10/12.
export default function sitemap(): MetadataRoute.Sitemap {
  const { SITE_URL } = loadWebEnv();

  return [
    {
      url: new URL("/", SITE_URL).toString(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: new URL("/catalogo", SITE_URL).toString(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
