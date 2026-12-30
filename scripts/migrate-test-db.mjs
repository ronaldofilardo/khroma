import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const fileTestUrl = ['.env.local', '.env']
  .filter(existsSync)
  .map((path) => readFileSync(path, 'utf-8').match(/DATABASE_TEST_URL=["']?([^"'\r\n]+)["']?/))
  .find((match) => match !== null)?.[1];
const testUrl =
  process.env.DATABASE_TEST_URL?.trim() ||
  fileTestUrl ||
  'postgresql://postgres:123456@localhost:5432/khroma_db_test';

let databaseName = '';
try {
  databaseName = decodeURIComponent(new URL(testUrl).pathname.slice(1));
} catch {
  databaseName = '';
}

if (databaseName !== 'khroma_db_test') {
  console.error('ERRO FATAL: DATABASE_TEST_URL não aponta para khroma_db_test!');
  process.exit(1);
}

console.log('Aplicando migrations no banco de teste: khroma_db_test...');
execSync('pnpm prisma migrate deploy', {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: testUrl,
    DIRECT_URL: testUrl,
  },
});
console.log('Banco khroma_db_test atualizado com sucesso!');
