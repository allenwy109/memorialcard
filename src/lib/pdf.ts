import {
  PDFDocument,
  PDFPage,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
  StandardFonts,
} from "pdf-lib";
import { buildImpositionLayout, panel } from "./layout";
import { fonts, checkTextOverflow, coverWarning } from "./preflight";
import { needsRaster, sanitize } from "./sanitize";
import type { Program, Size, Template } from "./templates";
export { buildImpositionLayout };
function color(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((v) => parseInt(v, 16) / 255);
  return rgb(r, g, b);
}
const sage = color("#3F5E51");
function fold(sheet: PDFPage, full = false) {
  for (const [a, b] of full
    ? [[0, 612]]
    : [
        [0, 10],
        [602, 612],
      ])
    sheet.drawLine({
      start: { x: 396, y: a },
      end: { x: 396, y: b },
      thickness: 0.5,
      color: sage,
      dashArray: full ? [5, 4] : undefined,
    });
}
type TextMark = Extract<ReturnType<typeof panel>[number], { kind: "text" }>;

function rasterLine(m: TextMark) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const family =
    m.face === "Helvetica"
      ? "Arial, Helvetica, sans-serif"
      : '"Times New Roman", Times, serif';
  const font = `${m.face === "Times-Italic" ? "italic " : ""}${m.size}px ${family}`;
  ctx.font = font;
  const metrics = ctx.measureText(m.value);
  const width = Math.max(metrics.width, metrics.actualBoundingBoxRight);
  const scaleX = width && m.length ? Math.min(1, m.length / width) : 1;
  // Leave room for italic overhangs and combining marks around the baseline.
  const left = Math.max(0, metrics.actualBoundingBoxLeft) * scaleX + 1;
  const baseline = Math.max(1.2 * m.size, metrics.actualBoundingBoxAscent) + 1;
  const descent = Math.max(0.4 * m.size, metrics.actualBoundingBoxDescent) + 1;
  canvas.width = Math.ceil(3 * (left + width * scaleX + 1));
  canvas.height = Math.ceil(3 * (baseline + descent));
  ctx.scale(3 * scaleX, 3);
  ctx.font = font;
  ctx.fillStyle = m.color;
  ctx.fillText(m.value, left / scaleX, baseline);
  return {
    png: canvas.toDataURL("image/png"),
    left,
    baseline,
    width: canvas.width / 3,
    height: canvas.height / 3,
  };
}

export async function generateProgramPdf(
  program: Program,
  template: Template = "classic-ivory",
  fontSize: Size = 10,
  portrait?: string | Uint8Array,
  foldTicks = true,
  crop: "top" | "center" | "bottom" = "center",
) {
  const warning = coverWarning(program);
  if (warning) throw new Error(warning);
  const overflow = checkTextOverflow(
    program,
    fontSize,
    template === "warm-minimal",
  ).find((r) => r.isOverflowing);
  if (overflow) throw new Error(overflow.message);
  const doc = await PDFDocument.create();
  const faces = await Promise.all(fonts.map((f) => doc.embedFont(f)));
  const png =
    typeof portrait === "string"
      ? portrait.startsWith("data:image/png")
      : portrait?.[0] === 137;
  const image = portrait
    ? png
      ? await doc.embedPng(portrait)
      : await doc.embedJpg(
          typeof portrait === "string" ? portrait : Uint8Array.from(portrait),
        )
    : null;
  for (const panels of buildImpositionLayout()) {
    const sheet = doc.addPage([792, 612]);
    for (const loc of panels)
      for (const m of panel(loc.page, program, template, fontSize, !!image)) {
        const x = loc.x + m.x,
          y = 612 - m.y,
          c = color(m.color);
        if (m.kind === "rect")
          sheet.drawRectangle({
            x,
            y: y - m.h,
            width: m.w,
            height: m.h,
            ...(m.stroke
              ? { borderWidth: m.stroke, borderColor: c }
              : { color: c }),
          });
        if (m.kind === "text") {
          const unsupported = needsRaster(m.value);
          const line =
            unsupported && typeof document !== "undefined"
              ? rasterLine(m)
              : undefined;
          if (line) {
            sheet.drawImage(await doc.embedPng(line.png), {
              x: x - line.left,
              y: y + line.baseline - line.height,
              width: line.width,
              height: line.height,
            });
            continue;
          }
          sheet.drawText(unsupported ? sanitize(m.value) : m.value, {
            x,
            y,
            font: faces[fonts.indexOf(m.face)],
            size: m.size,
            color: c,
          });
        }
        if (m.kind === "path")
          sheet.drawSvgPath(m.d, {
            x,
            y,
            borderColor: c,
            borderWidth: m.stroke,
          });
        if (m.kind === "photo" && image) {
          const scale = Math.max(216 / image.width, 270 / image.height),
            w = image.width * scale,
            h = image.height * scale;
          sheet.pushOperators(
            pushGraphicsState(),
            rectangle(x, y - 270, 216, 270),
            clip(),
            endPath(),
          );
          sheet.drawImage(image, {
            x: x + (216 - w) / 2,
            y: y - h + (h - 270) * (crop === "top" ? 0 : crop === "bottom" ? 1 : .5),
            width: w,
            height: h,
          });
          sheet.pushOperators(popGraphicsState());
        }
      }
    if (foldTicks) fold(sheet);
  }
  return doc.save();
}
export async function generateCalibrationTestPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [i, panels] of buildImpositionLayout().entries()) {
    const sheet = doc.addPage([792, 612]);
    fold(sheet, true);
    for (const { x, page } of panels) {
      function center(str: string, y: number, size = 13) {
        sheet.drawText(str, {
          x: x + 198 - font.widthOfTextAtSize(str, size) / 2,
          y,
          size,
          color: sage,
          font,
        });
      }
      center("^  TOP  ^", 550, 18);
      center(i ? "INSIDE" : "OUTSIDE", 430);
      center(
        `Page ${page} (${["", "Front Cover", "Inside Left", "Inside Right", "Back Cover"][page]})`,
        330,
        23,
      );
      const lines = i
        ? [
            "Fold verification checklist",
            "[  ] Both TOP labels point up.",
            "[  ] Page 1 is on the front when folded.",
            "[  ] Pages 2 and 3 open upright.",
          ]
        : [
            "Short-Edge Flip",
            "Print double-sided on US Letter.",
            "Landscape, actual size (100%).",
            "Fold at the dotted line with Page 1 facing out.",
          ];
      lines.forEach((line, j) => center(line, 225 - j * 26, j ? 13 : 17));
    }
  }
  return doc.save();
}
