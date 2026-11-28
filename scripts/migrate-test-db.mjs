import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

let envContent = '';
if (existsSync('.env')) {
  envContent = readFileSync('.env', 'utf-8');
} else if (existsSync('.env.local')) {
  envContent = readFileSync('.env.local', 'utf-8');
}

const match = envContent.match(/DATABASE_TEST_URL=["']?([^"'\r\n]+)["']?/);
const testUrl = match ? match[1] : 'postgresql://postgres:123456@localhost:5432/khroma_db_test';

if (!testUrl.includes('khroma_db_test')) {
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
