#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsDir = join(root, 'docs');
const errors = [];

function checkCanonicalCounts() {
  const readme = readFileSync(join(docsDir, 'README.md'), 'utf8');
  const schema = readFileSync(join(root, 'prisma', 'schema.prisma'), 'utf8');
  const models = (schema.match(/^model /gm) || []).length;
  const enums = (schema.match(/^enum /gm) || []).length;
  const migrations = readdirSync(join(root, 'prisma', 'migrations'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).length;

  const expected = [
    ['models', models, /\*\*(\d+)\s+models\*\*/],
    ['enums', enums, /\*\*(\d+)\s+enums\*\*/],
    ['migrations', migrations, /\*\*(\d+)\s+migrations\*\*/],
  ];

  for (const [label, actual, pattern] of expected) {
    const match = readme.match(pattern);
    if (!match) {
      errors.push(`docs/README.md: contagem de "${label}" não encontrada`);
      continue;
    }
    const documented = Number(match[1]);
    if (documented !== actual) {
      errors.push(`docs/README.md: ${label} = ${documented}, mas prisma tem ${actual}`);
    }
  }
}

function listPeanuts() {
  const modulesDir = join(root, 'src', 'modules');
  return readdirSync(modulesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(modulesDir, entry.name, 'README.md'))
    .filter((filePath) => existsSync(filePath));
}

function listFilesToAudit() {
  const liveDocs = readdirSync(docsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => join(docsDir, entry.name));

  return [
    join(root, 'README.md'),
    join(root, 'src', 'server', 'README.md'),
    ...liveDocs,
    join(docsDir, 'archive', 'changelog-entregas.md'),
    ...listPeanuts(),
  ].filter((filePath) => existsSync(filePath));
}

function checkPeanutFiles(filePath) {
  const moduleDir = dirname(filePath);
  const rel = relative(root, filePath);
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);

  for (const line of lines) {
    if (/removido|históric|legad/i.test(line)) continue;
    for (const match of line.matchAll(/`([\w./-]+\.ts)`/g)) {
      const ref = match[1];
      if (ref.includes('*')) continue;
      const candidates = ref.startsWith('src/')
        ? [join(root, ref)]
        : [
            join(moduleDir, 'server', ref),
            join(moduleDir, 'domain', ref),
            join(moduleDir, 'components', ref),
            join(moduleDir, 'hooks', ref),
            join(moduleDir, ref),
          ];
      if (!candidates.some((candidate) => existsSync(candidate))) {
        errors.push(`${rel}: arquivo citado não existe -> ${ref}`);
      }
    }
  }
}

function checkLinks(filePath) {
  const content = readFileSync(filePath, 'utf8');
  const rel = relative(root, filePath);
  const linkRegex = /\]\(([^)#]+)(?:#[^)]*)?\)/g;

  for (const match of content.matchAll(linkRegex)) {
    const target = match[1].trim();
    if (!target || target.startsWith('http://') || target.startsWith('https://') || target.startsWith('mailto:') || target.startsWith('file:')) {
      continue;
    }
    const resolved = resolve(dirname(filePath), target);
    if (!existsSync(resolved)) {
      errors.push(`${rel}: link relativo quebrado -> ${target}`);
    }
  }
}

function checkStaleMarkers(filePath) {
  const content = readFileSync(filePath, 'utf8');
  const rel = relative(root, filePath);
  if (rel.includes('archive')) return;

  const patterns = [
    ['(a criar)', /\(a criar\)/i],
    ['351 testes', /351 testes/i],
  ];
  for (const [label, regex] of patterns) {
    if (regex.test(content)) {
      errors.push(`${rel}: marcador desatualizado encontrado -> "${label}"`);
    }
  }
}

checkCanonicalCounts();
for (const filePath of listFilesToAudit()) {
  checkLinks(filePath);
  checkStaleMarkers(filePath);
}
for (const peanut of listPeanuts()) {
  checkPeanutFiles(peanut);
}

if (errors.length > 0) {
  console.error('docs-drift: FAIL');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log('docs-drift: PASS (contagens, links relativos, marcadores e Peanuts verificados)');
