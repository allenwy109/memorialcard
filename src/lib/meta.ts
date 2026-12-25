import type { Metadata } from "next";
export const base = "https://memorialcard.aiotfy.com";
export const routes = [
  "/",
  "/us-letter-bifold-printing-guide/",
  "/order-of-service-examples/",
  "/pricing/",
  "/privacy/",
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
