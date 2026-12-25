import { Font, Encodings } from "@pdf-lib/standard-fonts";
import { normalizeText, sanitize } from "./sanitize";
import type { Program, Size } from "./templates";

export function checkPhotoResolution(
  widthPx = 0,
  heightPx = 0,
  frameWidthInches = 3,
  frameHeightInches = 3.75,
) {
  if (
    ![widthPx, heightPx, frameWidthInches, frameHeightInches].every(
      (v) => Number.isFinite(v) && v > 0,
    )
  )
    return {
      status: "none",
      effectiveDpi: 0,
      message: "Choose a photo to check print quality.",
    };
  const dpi = Math.min(
    widthPx / frameWidthInches,
    heightPx / frameHeightInches,
  );
  const effectiveDpi = Math.floor(dpi);
  return dpi >= 300
    ? {
        status: "ready",
        effectiveDpi,
        message: `Print-Ready at ${effectiveDpi} DPI`,
      }
    : {
        status: "warning",
        effectiveDpi,
        message: `At ${effectiveDpi} DPI this photo may print softly. Try a larger original for 300 DPI.`,
      };
}

export const margin = 36,
  panelWidth = 396,
  height = 612,
  safeWidth = panelWidth - 2 * margin;
export const fonts = ["Times-Roman", "Times-Italic", "Helvetica"] as const;
export type Face = (typeof fonts)[number];
const metrics = new Map<Face, Font>();
// Standard PDF text operators use individual glyph advances without pair kerning.
export function width(text: string, size: number, face: Face = "Times-Roman") {
  if (!metrics.has(face)) metrics.set(face, Font.load(face));
  const font = metrics.get(face)!;
  let units = 0;
  for (const c of sanitize(text))
    units +=
      font.getWidthOfGlyph(
        Encodings.WinAnsi.encodeUnicodeCodePoint(c.charCodeAt(0)).name,
      ) || 0;
  return (units * size) / 1000;
}
export function wrap(raw: string, size: number, face: Face) {
  const lines: string[] = [];
  if (!raw.trim()) return lines;
  for (const paragraph of normalizeText(raw).trim().split("\n")) {
    let line = "",
      used = 0;
    for (const word of paragraph.trim().split(/\s+/)) {
      const w = width(word, size, face),
        space = line ? width(" ", size, face) : 0;
      if (line && used + space + w > safeWidth) {
        lines.push(line);
        line = "";
        used = 0;
      }
      if (w <= safeWidth) {
        if (line) {
          line += " ";
          used += space;
        }
        line += word;
        used += w;
      } else
        for (const char of word) {
          const cw = width(char, size, face);
          if (used + cw > safeWidth) {
            lines.push(line);
            line = "";
            used = 0;
          }
          line += char;
          used += cw;
        }
    }
    lines.push(line);
  }
  return lines;
}
export const leading = (size: Size) => size * 1.5;
export function coverWarning(program: Program) {
  return normalizeText(program.service).split("\n").length > 2
    ? "Only two lines fit on the front cover. Please shorten the service details."
    : "";
}
export function measure(
  p: Program,
  size: Size,
  page: 2 | 3 | 4,
  modern = false,
) {
  const face = modern ? "Helvetica" : "Times-Roman";
  const blocks = (
    page === 2
      ? [p.orderOfService]
      : page === 3
        ? [p.obituary]
        : [p.acknowledgements, p.poem, p.reception]
  ).map((value, i) =>
    wrap(value, size, i === 1 && !modern ? "Times-Italic" : face),
  );
  // First heading and ornament take 80 points. Reserve space for each additional divider.
  const reserved =
    80 + (blocks[1]?.length ? 40 : 0) + (blocks[2]?.length ? 56 : 0);
  const maxLines = Math.floor((height - 2 * margin - reserved) / leading(size));
  const usedLines = blocks.flat().length;
  return {
    blocks,
    usedLines,
    maxLines,
    overflowLines: Math.max(0, usedLines - maxLines),
  };
}
export function checkTextOverflow(
  program: Program,
  fontSizePt: Size,
  modern = false,
) {
  return ([2, 3, 4] as const).map((page) => {
    const { blocks, usedLines, maxLines, overflowLines } = measure(
      program,
      fontSizePt,
      page,
      modern,
    );
    const isOverflowing = overflowLines > 0;
    const recommendedFontSize = isOverflowing
      ? (([9.5, 9] as const).find(
          (s) =>
            s < fontSizePt && !measure(program, s, page, modern).overflowLines,
        ) ?? null)
      : null;
    const suggestedWordTrim = isOverflowing
      ? Math.max(
          1,
          blocks.flat().slice(maxLines).join(" ").trim().split(/\s+/).length,
        )
      : 0;
    const advice = recommendedFontSize
      ? `Try ${recommendedFontSize} pt or trim`
      : "Trim";
    const message = !isOverflowing
      ? `Page ${page} fits`
      : `Page ${page} is over by ${overflowLines} line${overflowLines === 1 ? "" : "s"}. ${advice} about ${suggestedWordTrim} words or remove blank lines.`;
    return {
      page,
      usedLines,
      maxLines,
      overflowLines,
      isOverflowing,
      recommendedFontSize,
      suggestedWordTrim,
      message,
    };
  });
}
