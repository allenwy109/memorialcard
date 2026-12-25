import {
  Face,
  leading,
  measure,
  width,
  margin,
  height,
  safeWidth,
  panelWidth,
} from "./preflight";
import { normalizeText } from "./sanitize";
import type { Program, Size, Template } from "./templates";

export function buildImpositionLayout() {
  return (
    [
      [4, 1],
      [2, 3],
    ] as const
  ).map((pages, sheetIndex) =>
    pages.map((page, i) => ({
      sheetIndex,
      page,
      x: i * panelWidth,
      y: 0,
      width: panelWidth,
      height,
    })),
  );
}

type Mark = { x: number; y: number; color: string } & (
  | { kind: "text"; value: string; face: Face; size: number; length: number }
  | { kind: "rect"; w: number; h: number; stroke?: number }
  | { kind: "path"; d: string; stroke: number }
  | { kind: "photo" }
);
const ink = "#1F2924",
  sage = "#3F5E51";
export function panel(
  page: 1 | 2 | 3 | 4,
  p: Program,
  theme: Template,
  size: Size,
  photo: boolean,
) {
  const marks: Mark[] = [];
  const botanical = theme === "botanical-sage",
    modern = theme === "warm-minimal";
  const normal = modern ? "Helvetica" : "Times-Roman",
    italic = modern ? "Helvetica" : "Times-Italic";
  const accent = botanical ? sage : ink;
  function text(
    value: string,
    y: number,
    pt: number,
    face: Face = normal,
    color = ink,
    left = false,
  ) {
    value = normalizeText(value).replace(/\n/g, " ");
    if (!value.trim()) return;
    const size = Math.min(pt, (pt * safeWidth) / width(value, pt, face));
    const length = width(value, size, face);
    marks.push({
      kind: "text",
      x: left ? margin : 198 - length / 2,
      y,
      color,
      value,
      size,
      face,
      length,
    });
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    stroke?: number,
  ) {
    marks.push({ kind: "rect", x, y, w, h, color, stroke });
  }
  function divider(y: number) {
    if (!botanical) {
      rect(
        modern ? 177 : 134,
        y,
        modern ? 42 : 128,
        modern ? 1.6 : 0.6,
        accent,
      );
      return;
    }
    for (const sign of [-1, 1]) {
      let d = `M0 3 Q${sign * 25} 8 ${sign * 56} -6`;
      for (let i = 0; i < 4; i++) {
        const a = sign * (6 + 12 * i),
          b = 4 - i * i * 0.85;
        for (const side of [-1, 1]) {
          const tip = b + side * (11 - i) - i;
          d += ` M${a} ${b} Q${a + sign * 3} ${tip} ${a + sign * 13} ${tip} Q${a + sign * 9} ${b} ${a} ${b} Z`;
        }
      }
      marks.push({ kind: "path", x: 198, y, d, color: sage, stroke: 0.95 });
    }
  }
  rect(0, 0, 396, 612, theme === "classic-ivory" ? "#FAF8F4" : "#FFFFFF");
  if (!modern) {
    rect(17, 17, 362, 578, accent, 0.6);
    if (!botanical) rect(21, 21, 354, 570, accent, 0.35);
  }
  if (page === 1) {
    text(p.dedication, 77, modern ? 17 : 25, italic, accent);
    if (photo) {
      if (!modern) rect(85, 106, 226, 280, accent, 0.7);
      marks.push({ kind: "photo", x: 90, y: 111, color: ink });
    }
    text(p.name, photo ? 436 : 265, 36, normal, accent);
    text(p.dates, photo ? 470 : 304, 19);
    divider(photo ? 500 : 356);
    normalizeText(p.service)
      .split("\n")
      .slice(0, 2)
      .forEach((line, i) => text(line, 539 + i * 21, 15));
  } else {
    const { blocks, usedLines, maxLines } = measure(p, size, page, modern);
    const step = leading(size);
    let y =
      margin +
      (page === 3 ? 0 : Math.max(0, (maxLines - usedLines) * step * 0.42));
    text(
      ["", "", "Order of Service", "Obituary", "Acknowledgements"][page],
      y + 26,
      24,
      normal,
      accent,
    );
    divider(y + 55);
    y += 80;
    blocks.forEach((lines, i) => {
      if (!lines.length) return;
      if (i === 1) {
        divider(y + 20);
        y += 40;
      }
      if (i === 2) {
        text("Reception", y + 38, 20, normal, accent);
        y += 56;
      }
      for (const line of lines) {
        if (y + step <= height - margin)
          text(
            line,
            y + size,
            size,
            i === 1 ? italic : normal,
            ink,
            page === 3,
          );
        y += step;
      }
    });
  }
  return marks;
}
