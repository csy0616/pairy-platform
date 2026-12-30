import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/home",
    name: "Pairy 페어리",
    short_name: "Pairy",
    description: "친구와 맞대는 안전 키링, 페어리",
    lang: "ko",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8f5f8",
    theme_color: "#f8f5f8",
    categories: ["social", "lifestyle", "photo"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "같이 찍기", url: "/booth" },
      { name: "내 명함", url: "/card" },
    ],
  };
}
