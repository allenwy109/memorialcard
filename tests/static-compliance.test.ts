import { expect, it } from "vitest";
import { createHash } from "node:crypto";
import { lstatSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { MEMORIAL_FAQS } from "../src/lib/geo";
import { routes, navRoutes } from "../src/lib/meta";
// Use the HTML parser shipped with Next to decode entities and omit scripts.
const { parse } = require("next/dist/compiled/node-html-parser");
const root = "https://memorialcard.aiotfy.com";
const paths = [
  "/",
  "/us-letter-bifold-printing-guide/",
  "/order-of-service-examples/",
  "/pricing/",
  "/privacy/",
  "/funeral-program-photo-resolution/",
  "/funeral-program-pages-upside-down/",
  "/funeral-program-paper-and-folding/",
  "/memorial-program-calibration-test-sheet/",
  "/memorial-program-text-fit-body-size/",
];
const read = (path: string) => readFileSync(path, "utf8");
function check(path: string) {
  expect(read(path), path).not.toMatch(
    /[\u2013\u2014]|\.pages\.dev|https?:\/\/(?:solo\.)?aiotfy\.com\b|fonts\.(?:googleapis|gstatic)\.com/i,
  );
}
it("ships the designer assets and crawl files without publishing workflows", () => {
  function checkWorkflows() {
    const reviewed: Record<string, string> = {
      "billing-check.yml": "ab88e2311846cb3cbb03f3040764b6f21a789eccaf0cbbb23a254b39c4f7dbc1",
      "hq-client.yml": "61a9d7853c59f4dbea5528dd80837d94cbf85406b962fd19cbb7bd8a8b70ca9e",
    };
    for (const dir of ["public", "out"])
      expect(existsSync(join(dir, ".github"))).toBe(false);
    expect(readdirSync(".github")).toEqual(["workflows"]);
    const files = readdirSync(".github/workflows");
    expect(files).toContain("billing-check.yml");
    if (existsSync("src/app/HqControls.tsx")) expect(files).toContain("hq-client.yml");
    for (const file of files) {
      const path = join(".github/workflows", file);
      expect(lstatSync(path).isFile()).toBe(true);
      expect(createHash("sha256").update(readFileSync(path)).digest("hex")).toBe(reviewed[file]);
    }
  }

  expect(routes).toEqual(paths);
  expect(read("public/sitemap.xml").match(/<loc>/g)).toHaveLength(paths.length);
  expect(navRoutes).toEqual(paths.slice(0, 5));
  checkWorkflows();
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
      if (/\.(?:tsx?|jsx?|css|xml|html|txt|svg|json|md)$/i.test(file)) {
        const path = join(dir, file);
        check(path);
        const source = read(path);
        expect(
          file.endsWith(".css")
            ? source.replace(/--[a-z][\w-]*/gi, "")
            : source,
          path,
        ).not.toContain("--");
      }
});
const commercial =
  /\$|\b(?:USD|price|pricing|free|paid|plan|cost|trial)\b|\/pricing\//i;
it("keeps FAQ and crawler answers factual and in sync", () => {
  const llms = read("public/llms.txt");
  expect(llms).not.toContain("!");
  expect(MEMORIAL_FAQS).toHaveLength(6);
  for (const { question, answer } of MEMORIAL_FAQS) {
    expect(question + " " + answer).not.toMatch(commercial);
    expect(question + " " + answer).not.toContain("!");
  }
  const answers = llms.split("## Questions and answers")[1];
  expect(answers).not.toMatch(commercial);
  for (const i of [0, 1, 3, 5]) {
    const { question, answer } = MEMORIAL_FAQS[i];
    expect(answers).toContain(question + "\n\n" + answer);
  }
});
const sites = [
  "localledger",
  "tonefolio",
  "w9ready",
  "kitpick",
  "stocklabel",
  "depositproof",
  "redact",
  "visatimeline",
  "bundleindex",
  "briefdeck",
  "seatpatch",
]
  .map((host) => "https://" + host + ".aiotfy.com")
  .concat("https://sutravedic.com");
const faqIndexes: Record<string, number[]> = {
  "/": [0, 1, 2, 3, 4, 5],
  [paths[5]]: [3, 0, 5],
  [paths[6]]: [2, 1, 0],
  [paths[7]]: [4, 1, 5],
};
if (existsSync("out")) {
  it("checks exported text assets for typographic dashes", () => {
    for (const file of readdirSync("out", {
      recursive: true,
      encoding: "utf8",
    }))
      if (/\.(?:js|css|xml|html|txt|svg|json|md|rsc)$/i.test(file))
        expect(/[\u2013\u2014]/.test(read(join("out", file))), file).toBe(
          false,
        );
  });
  it.each(paths)(
    "checks navigation, copy and structured data on %s",
    (path) => {
      const doc = parse(read("out" + path + "index.html"));
      const all = (selector: string): any[] => doc.querySelectorAll(selector);
      const texts = (selector: string) =>
        all(selector).map((node) => node.text);
      const links = (selector: string) =>
        all(selector + " a").map((node) => node.getAttribute("href"));
      expect(links("header")).toEqual(["/", ...navRoutes]);
      expect(links("footer").filter((url) => url.startsWith("https:"))).toEqual(
        sites,
      );
      for (const node of all("script[src],link[rel=stylesheet],img[src]"))
        expect(node.getAttribute("src") ?? node.getAttribute("href")).toMatch(
          /^\/(?!\/)/,
        );
      const schemas = all('script[type="application/ld+json"]').map((node) =>
        JSON.parse(node.rawText),
      );
      const expected =
        path === "/" ? ["SoftwareApplication"] : ["BreadcrumbList"];
      const guide = paths.slice(5).includes(path);
      if (guide || path === "/" || path === paths[1]) expected.push("HowTo");
      const newGuide = paths.slice(8).includes(path);
      if (faqIndexes[path] || newGuide) expected.push("FAQPage");
      expect(schemas.map((schema) => schema["@type"]).sort()).toEqual(
        expected.sort(),
      );
      for (const node of all("script,style,[hidden]")) node.remove();
      expect(doc.querySelector("body").text).not.toContain("!");
      expect(doc.querySelector("title").text).not.toContain("!");
      expect(
        doc.querySelector('meta[name="description"]').getAttribute("content"),
      ).not.toContain("!");
      if (guide) {
        const copy = doc.querySelector("main").structuredText;
        expect(
          path === paths[8]
            ? copy.replace(
                /free two-sided US Letter calibration test sheet|free calibration test sheet PDF/g,
                "",
              )
            : copy,
        ).not.toMatch(commercial);
        expect(links("main").join(" ")).not.toMatch(commercial);
        expect(all("main tbody tr")).toHaveLength(5);
      }
      if (newGuide) {
        const opening = texts("article > p")[0];
        const words = opening.trim().split(/\s+/).length;
        expect(words).toBeGreaterThanOrEqual(40);
        expect(words).toBeLessThanOrEqual(60);
        const howTo = schemas.find((schema) => schema["@type"] === "HowTo");
        expect(howTo.name).toBe(texts("h1")[0]);
        expect(howTo.description).toBe(opening);
        expect(all("article thead th")).toHaveLength(3);
        for (const row of all("article tbody tr"))
          expect(row.querySelectorAll("th,td")).toHaveLength(3);
        expect(links("article .editor-entry")).toEqual(["/"]);
        expect(texts("article > p").at(-1)).toBe(texts(".editor-entry")[0]);
        expect(texts(".editor-entry")[0]).toMatch(/Load sample|calibration/);
        const description = doc
          .querySelector('meta[name="description"]')
          .getAttribute("content");
        expect(description.length).toBeLessThanOrEqual(155);
        expect(description).not.toContain("-");
        const content = [
          doc.querySelector("main").structuredText,
          ...texts("title"),
          description,
          ...links("main"),
          JSON.stringify(schemas),
        ];
        expect(content.join(" ")).not.toMatch(
          /[\u2013\u2014!\x24]|\b(?:USD|prices?|pricing|offers?|trials?)\b|\.(?:pages\.dev|vercel\.app)/i,
        );
      }
      for (const schema of schemas) {
        expect(schema["@context"]).toBe("https://schema.org");
        expect(JSON.stringify(schema)).not.toMatch(
          /!|--|"(?:aggregateRating|reviews?|offers?|price\w*)":/i,
        );
        switch (schema["@type"]) {
          case "SoftwareApplication":
            expect(schema).toMatchObject({
              name: "MemorialCard",
              url: root + "/",
              description: doc
                .querySelector('meta[name="description"]')
                .getAttribute("content"),
              applicationCategory: "DesignApplication",
              operatingSystem: "Web Browser",
              publisher: { "@type": "Organization", name: "Aiotfy" },
            });
            break;
          case "BreadcrumbList":
            expect(schema.itemListElement).toEqual([
              {
                "@type": "ListItem",
                position: 1,
                item: root + "/",
                name: "Home",
              },
              {
                "@type": "ListItem",
                position: 2,
                item: root + path,
                name: texts("h1")[0],
              },
            ]);
            break;
          case "HowTo": {
            const steps = texts("main ol li");
            expect(steps).toHaveLength(guide ? 5 : path === "/" ? 4 : 3);
            expect(schema.step).toEqual(
              steps.map((text, i) => ({
                "@type": "HowToStep",
                position: i + 1,
                text,
              })),
            );
            expect(texts("h1,h2")).toContain(schema.name);
            expect(texts("main p")).toContain(schema.description);
            break;
          }
          case "FAQPage": {
            const questions = texts(".faq-list dt");
            const answers = texts(".faq-list dd");
            expect(answers).toHaveLength(questions.length);
            const items = questions.map((question, i) => ({
              question,
              answer: answers[i],
            }));
            if (newGuide) {
              expect(items.length).toBeGreaterThanOrEqual(3);
              expect(items.length).toBeLessThanOrEqual(4);
            } else {
              expect(items).toEqual(
                faqIndexes[path].map((i) => MEMORIAL_FAQS[i]),
              );
            }
            expect(schema.mainEntity).toEqual(
              items.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            );
            break;
          }
        }
      }
    },
  );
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
      const description = parse(html)
        .querySelector('meta[name="description"]')
        .getAttribute("content");
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(160);
      descriptions.add(description);
    }
    expect(titles.size).toBe(paths.length);
    expect(descriptions.size).toBe(paths.length);
  });
}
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
