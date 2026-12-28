import fs from 'node:fs';
import path from 'node:path';

export type OklchTuple = readonly [number, number, number];

export function oklchToLinearSrgb([lightness, chroma, hueDeg]: OklchTuple): readonly [number, number, number] {
  const hueRad = (hueDeg * Math.PI) / 180;
  const axisA = chroma * Math.cos(hueRad);
  const axisB = chroma * Math.sin(hueRad);
  const rootL = lightness + 0.3963377774 * axisA + 0.2158037573 * axisB;
  const rootM = lightness - 0.1055613458 * axisA - 0.0638541728 * axisB;
  const rootS = lightness - 0.0894841775 * axisA - 1.291485548 * axisB;
  const linL = rootL ** 3;
  const linM = rootM ** 3;
  const linS = rootS ** 3;
  return [
    4.0767416621 * linL - 3.3077115913 * linM + 0.2309699292 * linS,
    -1.2684380046 * linL + 2.6097574011 * linM - 0.3413193965 * linS,
    -0.0041960863 * linL - 0.7034186147 * linM + 1.707614701 * linS,
  ];
}

function relativeLuminance(rgb: readonly [number, number, number]): number {
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  return 0.2126 * clamp(rgb[0]) + 0.7152 * clamp(rgb[1]) + 0.0722 * clamp(rgb[2]);
}

export function wcagContrast(fg: OklchTuple, bg: OklchTuple): number {
  const lumA = relativeLuminance(oklchToLinearSrgb(fg));
  const lumB = relativeLuminance(oklchToLinearSrgb(bg));
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

export function parseOklchTokens(cssBlock: string): Record<string, OklchTuple> {
  const tokens: Record<string, OklchTuple> = {};
  const pattern = /(--[a-z0-9-]+)\s*:\s*oklch\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*\)/g;
  for (const match of cssBlock.matchAll(pattern)) {
    const [, name, lightness, chroma, hue] = match;
    if (name && lightness && chroma && hue) {
      tokens[name] = [Number(lightness), Number(chroma), Number(hue)];
    }
  }
  return tokens;
}

export function splitThemeBlocks(cssText: string): { light: string; dark: string } {
  const marker = ":root[data-theme='dark']";
  const index = cssText.indexOf(marker);
  if (index === -1) return { light: cssText, dark: '' };
  return { light: cssText.slice(0, index), dark: cssText.slice(index) };
}

export function collectUiFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectUiFiles(full, acc);
    } else if (/\.(tsx|css)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

export function findUndefinedCssVars(srcRoot: string, cssFiles: readonly string[]): string[] {
  const defined = new Set<string>();
  for (const file of cssFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const match of content.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) {
      if (match[1]) defined.add(match[1]);
    }
  }
  const missing = new Set<string>();
  for (const file of collectUiFiles(srcRoot)) {
    const content = fs.readFileSync(file, 'utf8');
    for (const match of content.matchAll(/var\((--[a-zA-Z0-9-]+)\)/g)) {
      const name = match[1];
      if (name && !defined.has(name) && !name.startsWith('--tw-')) {
        missing.add(`${path.relative(srcRoot, file).replace(/\\/g, '/')}:${name}`);
      }
    }
  }
  return [...missing].sort();
}
