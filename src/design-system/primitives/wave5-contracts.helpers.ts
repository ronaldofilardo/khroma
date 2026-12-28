import fs from 'node:fs';
import path from 'node:path';

function walkUiFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkUiFiles(full, acc);
    } else if (/\.(tsx|css)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const isInteractiveOutlineDrop = (lines: readonly string[], idx: number): boolean => {
  const line = lines[idx] ?? '';
  if (!/\b(?:focus:)?outline-none\b/.test(line)) return false;
  if (/focus-visible:|ring-|tabIndex=\{-1\}|khroma-modal-panel|academy-sidebar|pointer-fine:lg:static|max-h-\[92dvh\]|max-w-5xl/.test(line)) {
    return false;
  }
  const context = lines.slice(Math.max(0, idx - 6), idx).join(' ');
  return !/tabIndex=\{-1\}/.test(context);
};

const isCommentLine = (line: string): boolean => /^\s*(\/\/|\/\*|\*)/.test(line);

export function findWave5Gaps(srcRoot: string): {
  readonly text89: string[];
  readonly unicode: string[];
  readonly uppercaseTrack: string[];
  readonly modalNoBusy: string[];
  readonly inputOutlineNone: string[];
} {
  const text89: string[] = [];
  const unicode: string[] = [];
  const uppercaseTrack: string[] = [];
  const modalNoBusy: string[] = [];
  const inputOutlineNone: string[] = [];

  for (const file of walkUiFiles(srcRoot)) {
    const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');
    const content = fs.readFileSync(file, 'utf8');
    if (/modal|dialog|drawer/i.test(path.basename(relPath)) && /type=['"]submit['"]|onSubmit/.test(content) && !/aria-busy/.test(content)) {
      modalNoBusy.push(relPath);
    }
    const lines = content.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (isCommentLine(line)) return;
      if (/\btext-\[[89]px\]/.test(line)) text89.push(`${relPath}:${idx + 1}`);
      if (/[✓✕✔✗⚠ℹ▲▼▶↕★]|\u2139\uFE0F/.test(line)) unicode.push(`${relPath}:${idx + 1}`);
      if (/\buppercase\b/.test(line) && /\btracking-/.test(line)) uppercaseTrack.push(`${relPath}:${idx + 1}`);
      if (isInteractiveOutlineDrop(lines, idx)) inputOutlineNone.push(`${relPath}:${idx + 1}`);
    });
  }
  return {
    text89: text89.sort(),
    unicode: unicode.sort(),
    uppercaseTrack: uppercaseTrack.sort(),
    modalNoBusy: modalNoBusy.sort(),
    inputOutlineNone: inputOutlineNone.sort(),
  };
}
