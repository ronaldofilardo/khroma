import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

const fileUrl = ['.env.local', '.env']
  .filter(existsSync)
  .map((path) => readFileSync(path, 'utf8').match(/^DATABASE_TEST_URL=["']?([^"'\r\n]+)["']?\s*$/m)?.[1])
  .find(Boolean);
const url = process.env.DATABASE_TEST_URL?.trim() || fileUrl;
if (!url || decodeURIComponent(new URL(url).pathname.slice(1)) !== 'khroma_db_test') {
  throw new Error('DATABASE_TEST_URL must point to the isolated khroma_db_test database.');
}

const instanceA = new PrismaClient({ datasources: { db: { url } } });
const instanceB = new PrismaClient({ datasources: { db: { url } } });
const key = `integration-test:${randomUUID()}`;

async function consume(client) {
  const [result] = await client.$queryRaw`
    SELECT allowed, remaining, retry_after_seconds
    FROM public.consume_rate_limit_bucket(${key}::varchar(180), 1::integer, 60000::integer)
  `;
  return result;
}

async function main() {
  try {
    const results = await Promise.all([consume(instanceA), consume(instanceB)]);
    const allowed = results.filter((result) => result.allowed).length;
    const blocked = results.filter((result) => !result.allowed).length;
    if (allowed !== 1 || blocked !== 1) {
      throw new Error(`Expected one allowed and one blocked request; got ${allowed}/${blocked}.`);
    }
    console.log('Rate-limit multi-instance check passed (2 PostgreSQL clients, 1 allowed, 1 blocked).');
  } finally {
    await instanceA.$executeRaw`DELETE FROM public.rate_limit_buckets WHERE key = ${key}`;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([instanceA.$disconnect(), instanceB.$disconnect()]);
  });
