import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Fitness OS — Personal Performance",
    short_name: "Fitness OS",
    description: "Your personal training, nutrition and recovery tracker.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#090d0c",
    theme_color: "#090d0c",
    orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" }
    ]
  };
}
