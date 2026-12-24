import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RegiLens — Indian CIN & LLPIN Checker",
    short_name: "RegiLens",
    description:
      "Validate and decode Indian 21-character CINs and LLPINs in bulk with exact error pinpointing.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F8FC",
    theme_color: "#3B4CCA",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
