import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

/**
 * Executa um comando do Prisma CLI contra o banco LOCAL (khroma_db).
 *
 * Por quê: o Prisma CLI carrega sempre o `.env` (remoto) e ignora
 * DATABASE_URL vinda do ambiente quando o arquivo existe, enquanto o Next em
 * dev usa `.env.local`. Sem este wrapper, `pnpm db:deploy` migra o banco
 * errado. O alvo é forçado aqui — mesmo mecanismo de scripts/migrate-test-db.mjs.
 *
 * Uso: node scripts/prisma-local.mjs migrate deploy
 */

const args = process.argv.slice(2);
const SAFE_ARG = /^[\w.:-]+$/;

if (args.length === 0 || !args.every((arg) => SAFE_ARG.test(arg))) {
  console.error('Uso: node scripts/prisma-local.mjs <comando prisma> (ex.: migrate deploy)');
  process.exit(1);
}

if (!existsSync('.env.local')) {
  console.error('ERRO FATAL: arquivo .env.local não encontrado (banco local).');
  process.exit(1);
}

const envContent = readFileSync('.env.local', 'utf-8');
const urlMatch = envContent.match(/DATABASE_URL=["']?([^"'\r\n]+)["']?/);
const localUrl = urlMatch ? urlMatch[1] : '';

if (!localUrl.includes('khroma_db') || localUrl.includes('khroma_db_test')) {
  console.error('ERRO FATAL: DATABASE_URL de .env.local não aponta para khroma_db!');
  process.exit(1);
}

const directMatch = envContent.match(/DIRECT_URL=["']?([^"'\r\n]+)["']?/);
const directUrl = directMatch ? directMatch[1] : localUrl;

console.log(`Rodando "prisma ${args.join(' ')}" contra o banco local: khroma_db...`);
execSync(`pnpm prisma ${args.join(' ')}`, {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: localUrl,
    DIRECT_URL: directUrl,
  },
});
