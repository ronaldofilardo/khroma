import fs from 'node:fs';
import path from 'node:path';

function walkUiFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkUiFiles(full, acc);
    else if (/\.(tsx|css)$/.test(entry.name) && !/\.test\./.test(entry.name)) acc.push(full);
  }
  return acc;
}

const GLUED_ARROW_PATTERN = /(?:←\s+Voltar\b|\b(?:Academy|perfil|Equipamentos|Suporte|agora|Boleto)\s+→|\bCliente\s+→(?!\s*Pedido\b)|\bAsaas\s+→(?!\s*(?:<strong>|Khroma\b))|\b→\s*Integrador:)/;

export function findWave6Gaps(srcRoot: string): {
  readonly sub12Fonts: string[];
  readonly gluedCtaArrows: string[];
} {
  const sub12Fonts: string[] = [];
  const gluedCtaArrows: string[] = [];

  for (const file of walkUiFiles(srcRoot)) {
    const relPath = path.relative(process.cwd(), file).replace(/\\/g, '/');
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (/^\s*(\/\/|\/\*|\*)/.test(line)) return;
      if (/\btext-\[(?:8|9|10|11)px\]/.test(line)) sub12Fonts.push(`${relPath}:${idx + 1}`);
      if (GLUED_ARROW_PATTERN.test(line)) gluedCtaArrows.push(`${relPath}:${idx + 1}`);
    });
  }
  return { sub12Fonts: sub12Fonts.sort(), gluedCtaArrows: gluedCtaArrows.sort() };
}
