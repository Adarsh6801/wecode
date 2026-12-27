import type { MetadataRoute } from "next";

/** Lets learners add WeCode to their home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WeCode",
    short_name: "WeCode",
    description:
      "Learn DSA by talking it through, in the Indian language you think in.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1222",
    theme_color: "#0f1222",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
