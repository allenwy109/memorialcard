import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { PDFDocument, PDFRawStream, PDFArray } from "pdf-lib";
import {
  generateProgramPdf,
  generateCalibrationTestPdf,
  buildImpositionLayout,
} from "../src/lib/pdf";
import { sample, templates } from "../src/lib/templates";
import { panel } from "../src/lib/layout";
import { needsRaster, sanitize } from "../src/lib/sanitize";
async function streams(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  return doc.getPages().map((page) => {
    expect(page.getSize()).toEqual({ width: 792, height: 612 });
    const content = page.node.Contents();
    const refs = content instanceof PDFArray ? content.asArray() : [content];
    return refs
      .map((ref) =>
        inflateSync(
          (doc.context.lookup(ref) as PDFRawStream).getContents(),
        ).toString("latin1"),
      )
      .join("\n");
  });
}
function textOps(stream: string) {
  return [
    ...stream.matchAll(/1 0 0 1 ([\d.]+) ([\d.]+) Tm\s*<([\da-f]+)> Tj/gi),
  ].map(([, x, y, hex]) => ({
    x: +x,
    y: +y,
    value: Buffer.from(hex, "hex").toString("latin1"),
  }));
}
const expected = [
  [4, 1],
  [2, 3],
];
it("imposes outside and inside on two landscape sheets", () => {
  expect(buildImpositionLayout()).toEqual(
    expected.map((pair, sheetIndex) =>
      pair.map((page, i) => ({
        page,
        sheetIndex,
        x: i * 396,
        y: 0,
        width: 396,
        height: 612,
      })),
    ),
  );
});
function positions(pages: string[], labels: string[]) {
  expected.forEach((pair, i) =>
    pair.forEach((page, side) => {
      const matches = textOps(pages[i]).filter(
        (op) => op.value === labels[page],
      );
      expect(matches).toHaveLength(1);
      expect(matches[0].x).toBeGreaterThanOrEqual(396 * side + 36);
      expect(matches[0].x).toBeLessThan(396 * (side + 1) - 36);
      expect(matches[0].y).toBeGreaterThan(36);
      expect(matches[0].y).toBeLessThan(576);
    }),
  );
}
it.each(templates)("places actual text for $name correctly", async ({ id }) => {
  positions(await streams(await generateProgramPdf(sample, id)), [
    "",
    sample.name,
    "Order of Service",
    "Obituary",
    "Acknowledgements",
  ]);
});
it("prints calibration labels and instructions", async () => {
  const pages = await streams(await generateCalibrationTestPdf());
  positions(pages, [
    "",
    "Page 1 (Front Cover)",
    "Page 2 (Inside Left)",
    "Page 3 (Inside Right)",
    "Page 4 (Back Cover)",
  ]);
  for (const page of pages) {
    expect(textOps(page).filter((op) => op.value === "^  TOP  ^")).toHaveLength(
      2,
    );
    expect(page).toMatch(/396 0 m\s+396 612 l/);
  }
  expect(textOps(pages[0]).some((op) => op.value === "Short-Edge Flip")).toBe(
    true,
  );
  expect(textOps(pages[1]).some((op) => op.value.includes("checklist"))).toBe(
    true,
  );
});
it.each(["jpeg", "png"])(
  "embeds a valid %s file and data URL",
  async (type) => {
    const data = readFileSync("tests/fixtures/photo." + type);
    browserCanvas();
    vi.spyOn(URL, "createObjectURL").mockReturnValue(
      `data:image/${type};base64,${data.toString("base64")}`,
    );
    for (const input of [
      data,
      `data:image/${type};base64,${data.toString("base64")}`,
    ]) {
      const [outside, inside] = await streams(
        await generateProgramPdf(sample, "botanical-sage", 10, input),
      );
      expect(outside).toMatch(/\/Image-\d+ Do/);
      expect(inside).not.toContain("/Image-");
    }
  },
);
it("normalizes punctuation and unsupported characters", async () => {
  const value = "Renée 李 العربية \u2013 café \u2014 “Zoë”";
  expect(sanitize(value)).toMatch(/^Renée .* - café - "Zoë"$/);
  const program = Object.fromEntries(
    Object.keys(sample).map((k) => [k, value]),
  ) as typeof sample;
  for (const page of await streams(await generateProgramPdf(program))) {
    const output = textOps(page)
      .map((op) => op.value)
      .join(" ");
    expect(output).toContain("Renée");
    expect(output).not.toMatch(/[\x96\x97\u2013\u2014]/);
  }
});
it("prevents export when content would be lost", async () => {
  await expect(
    generateProgramPdf({ ...sample, service: "One\nTwo\nThree" }),
  ).rejects.toThrow("two lines");
  await expect(
    generateProgramPdf({ ...sample, obituary: "Line\n".repeat(60) }),
  ).rejects.toThrow("Page 3");
});

it("detects text outside WinAnsi", () => {
  for (const text of ["Łukasz", "Nguyễn", "王芳"])
    expect(needsRaster(text)).toBe(true);
  for (const text of ["Jane Smith", "Zoë"])
    expect(needsRaster(text)).toBe(false);
});

it("keeps normalized international text in cover and wrapped body marks", () => {
  const line = "Łukasz\tNguyễn “王芳”";
  const program = { ...sample, service: "One\r\n" + line, obituary: line };
  for (const page of [1, 3] as const) {
    expect(panel(page, program, "classic-ivory", 10, false)).toContainEqual(
      expect.objectContaining({ kind: "text", value: 'Łukasz Nguyễn "王芳"' }),
    );
  }
});

it("falls back to printable text without a browser canvas", async () => {
  const name = "Łukasz Nguyễn 王芳";
  const [outside] = await streams(
    await generateProgramPdf({ ...sample, name }),
  );
  expect(textOps(outside).map((op) => op.value)).toContain(sanitize(name));
  expect(outside).not.toContain("/Image-");
});
import { vi, afterEach } from "vitest";
import { createCanvas, Image } from "@napi-rs/canvas";
import { PDFName } from "pdf-lib";

function browserCanvas() {
  vi.stubGlobal("Image", Image);
  vi.stubGlobal("document", { createElement: () => createCanvas(1, 1) });
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it.each(["top", "center", "bottom"] as const)(
  "embeds only the %s crop pixels",
  async (crop) => {
    browserCanvas();
    const source = createCanvas(8, 30);
    const ctx = source.getContext("2d");
    for (const [i, color] of ["#ff0000", "#00ff00", "#0000ff"].entries()) {
      ctx.fillStyle = color;
      ctx.fillRect(0, i * 10, 8, 10);
    }
    const bytes = await generateProgramPdf(
      sample,
      "classic-ivory",
      10,
      source.toDataURL("image/png"),
      true,
      crop,
    );
    const doc = await PDFDocument.load(bytes);
    const images = doc.context
      .enumerateIndirectObjects()
      .map(([, obj]) => obj)
      .filter(
        (obj): obj is PDFRawStream =>
          obj instanceof PDFRawStream &&
          obj.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"),
      );
    expect(images).toHaveLength(1);
    const pixels = inflateSync(images[0].getContents());
    const rgb = { top: [255, 0, 0], center: [0, 255, 0], bottom: [0, 0, 255] }[
      crop
    ];
    expect([...pixels]).toEqual(Array(80).fill(rgb).flat());
  },
);
