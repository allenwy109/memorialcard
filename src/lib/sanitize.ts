import { Encodings } from "@pdf-lib/standard-fonts";

export function sanitize(text: string) {
  const normalized = text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
  const supported = (c: string) =>
    Encodings.WinAnsi.canEncodeUnicodeCodePoint(c.codePointAt(0)!);
  return Array.from(normalized, (c) => {
    if (c === "\n" || supported(c)) return c;
    const base = c.normalize("NFKD").replace(/\p{M}/gu, "");
    return Array.from(base).every(supported) ? base : "?";
  }).join("");
}
