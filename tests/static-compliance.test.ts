import { expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const root = "https://memorialcard.aiotfy.com";
const paths = [
  "/",
  "/us-letter-bifold-printing-guide/",
  "/order-of-service-examples/",
  "/pricing/",
  "/privacy/",
];
const read = (path: string) => readFileSync(path, "utf8");
function check(path: string) {
  expect(read(path), path).not.toMatch(
    /[\u2013\u2014]|\.pages\.dev|https?:\/\/(?:solo\.)?aiotfy\.com\b|fonts\.(?:googleapis|gstatic)\.com/i,
  );
}
it("ships the designer assets, crawl files and no workflows", () => {
  expect(existsSync(".github")).toBe(false);
  for (const file of [
    "logo.svg",
    "logo-dark.svg",
    "favicon.svg",
    "og-memorialcard.png",
    "robots.txt",
    "sitemap.xml",
    "llms.txt",
  ])
    expect(existsSync("public/" + file)).toBe(true);
  expect(read("public/robots.txt")).toContain(root + "/sitemap.xml");
  for (const path of paths) {
    expect(read("public/sitemap.xml")).toContain(
      "<loc>" + root + path + "</loc>",
    );
    expect(read("public/llms.txt")).toContain("(" + root + path + ")");
  }
});
it("checks source and public text", () => {
  for (const dir of ["src", "public"])
    for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" }))
      if (/\.(?:tsx?|jsx?|css|xml|html|txt|svg|json|md)$/i.test(file))
        check(join(dir, file));
});
if (existsSync("out"))
  it("verifies every exported route and unique metadata", () => {
    const titles = new Set(),
      descriptions = new Set();
    for (const path of paths) {
      const file = "out" + path + "index.html";
      check(file);
      const html = read(file);
      for (const str of [
        'rel="canonical" href="' + root + path + '"',
        "<span>by Aiotfy</span>",
        "mailto:memorialcard@aiotfy.com",
        'property="og:url" content="' + root + path + '"',
        'property="og:image" content="' + root + '/og-memorialcard.png"',
        'name="twitter:title"',
        'name="twitter:description"',
        'property="og:description"',
      ])
        expect(html.includes(str), str).toBe(true);
      titles.add(html.match(/<title>(.*?)<\/title>/)![1]);
      descriptions.add(html.match(/name="description" content="([^"]+)"/)![1]);
    }
    expect(titles.size).toBe(5);
    expect(descriptions.size).toBe(5);
  });

it("describes aggregate analytics and checkout availability", () => {
  const privacy = read("src/app/privacy/page.tsx").replace(/\s+/g, " ");
  expect(privacy).toContain(
    "cookieless Cloudflare edge performance and aggregate pageview analytics",
  );
  expect(privacy).toContain(
    "never collects, logs, or uploads your photos, obituaries, names, or program text",
  );
  expect(privacy).not.toMatch(/no analytics scripts/i);
  const pricing = read("src/app/pricing/page.tsx");
  expect(pricing).not.toContain("Stripe Live");
  expect(pricing).toContain("Online checkout is opening soon.");
});
