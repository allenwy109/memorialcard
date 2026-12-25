import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The bundler emits literal punctuation from pdf-lib's character map.
// Preserve those code points as JavaScript escapes for the static export.
const chunks = "out/_next/static/chunks";
for (const file of readdirSync(chunks, { recursive: true })) {
  if (!file.endsWith(".js")) continue;
  const path = join(chunks, file);
  const source = readFileSync(path, "utf8");
  const escaped = source
    .replaceAll("\u2013", "\\u2013")
    .replaceAll("\u2014", "\\u2014");
  if (escaped !== source) writeFileSync(path, escaped);
}
