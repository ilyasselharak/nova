import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ElectroNova, électroménager au Maroc",
    short_name: "ElectroNova",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6fc",
    theme_color: "#1e2257",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
