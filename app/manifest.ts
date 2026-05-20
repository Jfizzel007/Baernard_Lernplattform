import type { MetadataRoute } from "next";

/**
 * PWA manifest — makes Bärnard installable as a homescreen app on
 * Android/Chrome/Edge and (with the apple-* meta tags in layout.tsx)
 * iOS Safari.
 *
 * Next.js serves this from /manifest.webmanifest automatically and
 * generates the matching <link rel="manifest"> in <head>.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bärnard — Englisch lernen",
    short_name: "Bärnard",
    description:
      "Persönlicher Englisch-Coach: KI-Unterhaltung, Vokabeln mit Spaced-Repetition, Sprechtraining.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf4e6",
    // Theme colour drives the Android status-bar tint. Matches the
    // cream plate the icons sit on so the chrome looks continuous.
    theme_color: "#faf4e6",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    categories: ["education", "productivity"],
    lang: "de",
  };
}
