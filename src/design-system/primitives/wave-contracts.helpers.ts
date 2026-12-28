import fs from 'node:fs';
import path from 'node:path';

export function findDuplicateTitles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findDuplicateTitles(full, acc);
    } else if (/^(page|not-found)\.tsx$/.test(entry.name)) {
      const txt = fs.readFileSync(full, 'utf8');
      if (/title:\s*['"`][^'"`]*KHROMA CRM['"`]/.test(txt)) {
        acc.push(path.relative(process.cwd(), full).replace(/\\/g, '/'));
      }
    }
  }
  return acc.sort();
}

export function findConfigShadows(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findConfigShadows(full, acc);
    } else if (entry.name.endsWith('.tsx')) {
      const txt = fs.readFileSync(full, 'utf8');
      if (/\bshadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner)\b/.test(txt)) {
        acc.push(path.relative(process.cwd(), full).replace(/\\/g, '/'));
      }
    }
  }
  return acc.sort();
}
