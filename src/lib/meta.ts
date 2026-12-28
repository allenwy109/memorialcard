import type { Metadata } from "next";
export const base = "https://memorialcard.aiotfy.com";
export const navRoutes = [
  "/",
  "/us-letter-bifold-printing-guide/",
  "/order-of-service-examples/",
  "/pricing/",
  "/privacy/",
];
export const routes = [
  ...navRoutes,
  "/funeral-program-photo-resolution/",
  "/funeral-program-pages-upside-down/",
  "/funeral-program-paper-and-folding/",
  "/memorial-program-calibration-test-sheet/",
  "/memorial-program-text-fit-body-size/",
];
export function meta(
  index: number,
  name: string,
  description: string,
): Metadata {
  const url = base + routes[index],
    title = name + " | MemorialCard",
    images = [base + "/og-memorialcard.png"];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images,
      type: "website",
      siteName: "MemorialCard",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
