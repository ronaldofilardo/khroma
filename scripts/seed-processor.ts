import { prisma } from '@/lib/prisma';
import { createPasswordHash } from '@/server/password';
import { executeOperatorTransaction, type TenantTransaction } from '@/server/tenant-transaction';

const DEFAULT_ORG_NAME = 'XEQMATE';
const DEFAULT_USER_NAME = 'Processador XEQMATE';
const MIN_PASSWORD_LENGTH = 12;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function requireEnv(name: string, value: string | undefined): string {
  if (value === undefined || value.trim().length === 0) {
    throw new Error(`Variável de ambiente ausente: ${name}.`);
  }
  return value.trim();
}

function assertSafeTarget(rawDatabaseUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawDatabaseUrl);
  } catch {
    throw new Error('DATABASE_URL inválida.');
  }
  const isLocal = LOCAL_HOSTS.has(parsed.hostname.toLowerCase());
  const isProdEnv = process.env['NODE_ENV'] === 'production';
  const remoteAllowed = process.env['ALLOW_REMOTE_SEED'] === '1';
  if ((!isLocal || isProdEnv) && !remoteAllowed) {
    throw new Error(`Seed bloqueado para ${parsed.hostname}${parsed.pathname}. Defina ALLOW_REMOTE_SEED=1 para confirmar.`);
  }
  return `${parsed.hostname}${parsed.pathname}`;
}

async function resolveProcessorOrg(tx: TenantTransaction, orgName: string): Promise<{ id: string; name: string; linkedCnpj: boolean }> {
  const company = await tx.responsibleCompany.findFirst({
    where: { deletedAt: null, name: { contains: orgName, mode: 'insensitive' } },
    select: { name: true, documentEncrypted: true, documentHash: true },
  });
  const docHash = company?.documentHash ?? null;
  const docEncrypted = company?.documentEncrypted ?? null;

  if (docHash !== null) {
    const byDoc = await tx.organization.findFirst({ where: { documentHash: docHash, deletedAt: null }, select: { id: true, name: true } });
    if (byDoc !== null) return { ...byDoc, linkedCnpj: true };
  }

  const resolvedName = company?.name ?? orgName;
  const org = await tx.organization.upsert({
    where: { kind_name: { kind: 'PARCEIRA', name: resolvedName } },
    update: docHash && docEncrypted ? { documentHash: docHash, documentEncrypted: docEncrypted } : {},
    create: {
      name: resolvedName,
      kind: 'PARCEIRA',
      usesAsaas: false,
      commissionPercent: 0,
      ...(docHash && docEncrypted ? { documentHash: docHash, documentEncrypted: docEncrypted } : {}),
    },
    select: { id: true, name: true },
  });
  return { ...org, linkedCnpj: docHash !== null };
}

async function main(): Promise<void> {
  const targetLabel = assertSafeTarget(requireEnv('DATABASE_URL', process.env['DATABASE_URL']));
  const email = requireEnv('SEED_PROCESSOR_EMAIL', process.env['SEED_PROCESSOR_EMAIL']).toLowerCase();
  const password = requireEnv('SEED_PROCESSOR_PASSWORD', process.env['SEED_PROCESSOR_PASSWORD']);
  const orgName = process.env['SEED_PROCESSOR_ORG_NAME']?.trim() || DEFAULT_ORG_NAME;
  const fullName = process.env['SEED_PROCESSOR_NAME']?.trim() || DEFAULT_USER_NAME;

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_PROCESSOR_PASSWORD deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  }
  const passwordHash = await createPasswordHash(password);

  const summary = await executeOperatorTransaction(async (tx) => {
    const org = await resolveProcessorOrg(tx, orgName);
    const existing = await tx.user.findUnique({
      where: { email },
      select: { role: true, status: true, deletedAt: true },
    });
    if (existing !== null && existing.role !== 'PROCESSADOR') {
      throw new Error(`${email} já existe com papel ${existing.role}.`);
    }
    if (existing !== null && (existing.deletedAt !== null || existing.status !== 'ACTIVE')) {
      throw new Error(`${email} já existe, mas está inativo/arquivado (${existing.status}).`);
    }
    await tx.user.upsert({
      where: { email },
      update: {},
      create: { organizationId: org.id, email, fullName, passwordHash, role: 'PROCESSADOR', status: 'ACTIVE', mfaEnabled: false },
      select: { id: true },
    });
    return { org, created: existing === null };
  });

  const userState = summary.created ? 'criado' : 'já existia — preservado';
  const cnpjState = summary.org.linkedCnpj ? 'CNPJ vinculado do Fornecedor' : 'sem CNPJ de Fornecedor encontrado';
  process.stdout.write(`Seed PROCESSADOR [${targetLabel}]: org="${summary.org.name}" (${cnpjState}) | user=${email} (${userState})\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed PROCESSADOR falhou: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
