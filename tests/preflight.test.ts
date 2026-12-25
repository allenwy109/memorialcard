import { expect, it } from "vitest";
import { checkPhotoResolution, checkTextOverflow } from "../src/lib/preflight";
import { sample } from "../src/lib/templates";
it.each([
  [899, 1125, 299],
  [900, 1125, 300],
  [600, 750, 200],
  [1500, 1875, 500],
])("measures %i x %i", (w, h, effectiveDpi) => {
  const report = checkPhotoResolution(w, h);
  expect(report).toMatchObject({
    effectiveDpi,
    status: effectiveDpi >= 300 ? "ready" : "warning",
  });
  expect(report.message).toContain(effectiveDpi + " DPI");
});
it("ignores invalid dimensions", () => {
  for (const n of [undefined, 0, -1, Infinity, NaN]) {
    expect(checkPhotoResolution(n, 1125).status).toBe("none");
    expect(checkPhotoResolution(900, n).status).toBe("none");
  }
  expect(checkPhotoResolution(600, 600, 2, 2).status).toBe("ready");
});
it("fits all sample panels", () => {
  for (const modern of [true, false])
    expect(
      checkTextOverflow(sample, 10, modern).map((r) => r.overflowLines),
    ).toEqual([0, 0, 0]);
});
it.each([
  "orderOfService",
  "obituary",
  "acknowledgements",
  "poem",
  "reception",
])("detects overflow of %s", (field) => {
  const index = field === "orderOfService" ? 0 : field === "obituary" ? 1 : 2;
  const report = checkTextOverflow(
    { ...sample, [field]: "Words and memories. ".repeat(500) },
    10,
  )[index];
  expect(report.isOverflowing).toBe(true);
  expect(report.overflowLines).toBe(report.usedLines - report.maxLines);
  expect(report.suggestedWordTrim).toBeGreaterThan(0);
  expect(report.recommendedFontSize).toBeNull();
});
it.each([
  [32, 9.5],
  [34, 9],
])("finds the largest size for %i lines", (count, expected) => {
  const program = {
    ...sample,
    obituary: Array(count).fill("A memory").join("\n"),
  };
  expect(checkTextOverflow(program, 10)[1].recommendedFontSize).toBe(expected);
  expect(checkTextOverflow(program, 9)[1].overflowLines).toBe(0);
});
it("wraps continuous text using actual glyph widths", () => {
  const report = (char: string) =>
    checkTextOverflow({ ...sample, obituary: char.repeat(1800) }, 10)[1];
  expect(report("W").isOverflowing).toBe(true);
  expect(report("i").isOverflowing).toBe(false);
});
