import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname);
const theme = readFileSync(join(SRC, "styles/theme.css"), "utf8");

function tokens(): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const m of theme.matchAll(/--([\w-]+):\s*([^;]+);/g)) raw[m[1]] = m[2].trim();
  const resolve = (v: string): string => {
    const ref = v.match(/^var\(--([\w-]+)\)$/);
    return ref ? resolve(raw[ref[1]]) : v;
  };
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, resolve(v)]));
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

describe("brand", () => {
  const t = tokens();

  it.each(["midnight", "muted", "green-text", "gold-text", "raspberry-text"])("text color %s has 4.5:1 contrast on white", (name) => {
    expect(contrast(t[name], t.white)).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the darkened Sea Green and Marigold for small text, not the bright fills (concern 9)", () => {
    expect(contrast(t["sea-green"], t.white)).toBeLessThan(4.5);
    expect(contrast(t.marigold, t.white)).toBeLessThan(4.5);
    expect(t["green-text"]).toBe("#057a5f");
    expect(t["gold-text"]).toBe("#8a5a00");
  });

  it.each([
    ["sea-green", "midnight"],
    ["marigold", "midnight"],
    ["coral", "midnight"],
    ["sea-mist", "midnight"],
    ["negotiation-tint", "white"],
  ])("fill %s carries %s text at 4.5:1", (fill, ink) => {
    expect(contrast(t[fill], t[ink])).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the brand's white text on Raspberry and Cerulean at the large-text 3:1 floor", () => {
    // The brand fixes white on these fills; they fall short of 4.5:1 for small text. Reported in docs/STATUS.md.
    expect(contrast(t.raspberry, t.white)).toBeGreaterThanOrEqual(3);
    expect(contrast(t.cerulean, t.white)).toBeGreaterThanOrEqual(3);
  });

  it("has the brand colors and fonts", () => {
    expect(t["sea-green"]).toBe("#06d6a0");
    expect(t.midnight).toBe("#073b4c");
    expect(t["font-sans"]).toContain("Instrument Sans");
    expect(t["font-serif"]).toContain("Instrument Serif");
    expect(t["font-mono"]).toContain("JetBrains Mono");
  });

  it("holds hex values only in theme.css", () => {
    const offenders = sourceFiles(SRC)
      .filter((f) => !f.endsWith("styles/theme.css") && !/\.test\.tsx?$/.test(f))
      .filter((f) => /#[0-9a-fA-F]{3,8}\b/.test(readFileSync(f, "utf8").replace(/&#\d+;/g, "")));
    expect(offenders).toEqual([]);
  });

  it("has no exclamation marks in UI copy", () => {
    const offenders = sourceFiles(SRC)
      .filter((f) => !/\.test\.tsx?$/.test(f) && !f.includes("/test/"))
      .filter((f) => /[A-Za-z.]!(?=["'`<\s}])/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("has no single-edge borders in the stylesheet (brand: avoid)", () => {
    const css = readFileSync(join(SRC, "styles/app.css"), "utf8");
    expect(css).not.toMatch(/border-(top|bottom|left|right)\s*:/);
  });
});
