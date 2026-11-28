import { existsSync } from 'node:fs';

/**
 * Configuração global de testes (Trava de Segurança Anti-Desastre).
 *
 * REGRA ABSOLUTA DO SISTEMA:
 * O banco de desenvolvimento 'khroma_db' é EXPRESSAMENTE PROIBIDO para testes.
 * Todo e qualquer teste local DEVE rodar única e exclusivamente em 'khroma_db_test'.
 * Qualquer tentativa de conectar ao banco 'khroma_db' durante testes é abortada imediatamente.
 */

// 1. Carrega variáveis de ambiente se disponíveis
if (typeof process.loadEnvFile === 'function') {
  if (existsSync('.env')) {
    try {
      process.loadEnvFile('.env');
    } catch {
      // ignora se erro de parse
    }
  } else if (existsSync('.env.local')) {
    try {
      process.loadEnvFile('.env.local');
    } catch {
      // ignora se erro de parse
    }
  }
}

// 2. Força ambiente de teste
(process.env as unknown as Record<string, string | undefined>).NODE_ENV = 'test';

// 3. Fallback de chaves criptográficas para testes
process.env.FIELD_ENCRYPTION_KEY =
  process.env.FIELD_ENCRYPTION_KEY ?? '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.FIELD_HASH_PEPPER = process.env.FIELD_HASH_PEPPER ?? 'khroma_test_pepper_2026';

// 4. Determina a URL exclusiva de teste
const testDatabaseUrl =
  process.env.DATABASE_TEST_URL ??
  (process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace(/\/khroma_db(\?|$)/, '/khroma_db_test$1')
    : 'postgresql://postgres:123456@localhost:5432/khroma_db_test');

if (!testDatabaseUrl || !testDatabaseUrl.includes('khroma_db_test')) {
  throw new Error(
    'VIOLAÇÃO CRÍTICA DE SEGURANÇA: DATABASE_TEST_URL não configurada para khroma_db_test. Execução de testes cancelada.',
  );
}

// 5. Redireciona compulsoriamente todas as variáveis de banco para o banco de teste
process.env.DATABASE_TEST_URL = testDatabaseUrl;
process.env.DATABASE_URL = testDatabaseUrl;
process.env.DIRECT_URL = testDatabaseUrl;

// 6. Trava de segurança adicional: verifica se alguma variável ainda aponta para o banco proibido
if (
  process.env.DATABASE_URL.includes('/khroma_db?') ||
  process.env.DATABASE_URL.endsWith('/khroma_db') ||
  process.env.DIRECT_URL.includes('/khroma_db?') ||
  process.env.DIRECT_URL.endsWith('/khroma_db')
) {
  throw new Error(
    'BLOQUEIO DE SEGURANÇA ATIVADO: Tentativa de executar testes contra o banco khroma_db detectada e impedida!',
  );
}
