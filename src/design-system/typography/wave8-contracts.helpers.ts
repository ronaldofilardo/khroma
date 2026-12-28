import fs from 'node:fs';
import path from 'node:path';

function walkTsxFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsxFiles(full, acc);
    else if (/\.tsx$/.test(entry.name) && !/\.test\./.test(entry.name)) acc.push(full);
  }
  return acc;
}

function isExcludedPath(relPath: string): boolean {
  return (
    relPath.startsWith('src/design-system/typography/') ||
    relPath.startsWith('src/design-system/primitives/') ||
    relPath.startsWith('src/app/academy/') ||
    relPath === 'src/app/global-error.tsx'
  );
}

function checkLineForGaps(
  relPath: string,
  lines: string[],
  idx: number,
  rawHeadings: string[],
  rawHtmlForLabels: string[],
): void {
  const line = lines[idx] ?? '';
  if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
  if (/<h[1-6][\s>]/.test(line)) rawHeadings.push(`${relPath}:${idx + 1}`);
  if (/<label[\s>]/.test(line)) {
    const context = lines.slice(idx, idx + 3).join(' ');
    if (/htmlFor=/.test(context)) rawHtmlForLabels.push(`${relPath}:${idx + 1}`);
  }
}

export function findWave8Gaps(srcRoot: string): {
  readonly rawHeadings: string[];
  readonly rawHtmlForLabels: string[];
} {
  const rawHeadings: string[] = [];
  const rawHtmlForLabels: string[] = [];

  for (const file of walkTsxFiles(srcRoot)) {
    const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');
    if (isExcludedPath(relPath)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((_, idx) => checkLineForGaps(relPath, lines, idx, rawHeadings, rawHtmlForLabels));
  }

  return {
    rawHeadings: rawHeadings.sort(),
    rawHtmlForLabels: rawHtmlForLabels.sort(),
  };
}
