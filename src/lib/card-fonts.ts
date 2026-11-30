import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Font = {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700 | 800 | 900;
  style: "normal";
};

const FILES = [
  ["Inter", 500, "inter-latin-500-normal.woff"],
  ["Inter", 700, "inter-latin-700-normal.woff"],
  ["Inter", 800, "inter-latin-800-normal.woff"],
  ["Fraunces", 700, "fraunces-latin-700-normal.woff"],
  ["Fraunces", 900, "fraunces-latin-900-normal.woff"],
] as const;

let cache: Promise<Font[]> | null = null;

/** Fonts for social cards (Inter + Fraunces, both SIL OFL), loaded once. */
export function cardFonts() {
  cache ??= Promise.all(
    FILES.map(async ([name, weight, file]) => {
      const buf = await readFile(join(process.cwd(), "assets/fonts", file));
      return {
        name,
        weight,
        style: "normal" as const,
        data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
      };
    }),
  );
  return cache;
}
