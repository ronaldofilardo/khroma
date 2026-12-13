import { prisma } from '@/lib/prisma';
import { createPasswordHash } from '@/server/password';
import { executeOperatorTransaction, type TenantTransaction } from '@/server/tenant-transaction';

/**
 * Seed idempotente da operadora (R-32, R-45).
 *
 * Cria a organização OPERADORA e o primeiro usuário SUPORTE — as duas únicas
 * entidades que não podem nascer por fluxo autenticado, já que todo cadastro
 * pressupõe um SUPORTE existente.
 *
 * Regras:
 * - Rodar quantas vezes quiser: cada entidade é criada só se ausente.
 * - Nunca sobrescreve senha, papel ou organização de usuário existente.
 * - Credenciais vêm do ambiente; nenhum literal no repositório (R-43, SB-22).
 * - MFA fica pendente (`mfaEnabled: false`) — habilitar no primeiro acesso do SUPORTE (SB-01).
 */

const OPERATOR_NAME = process.env['SEED_OPERATOR_NAME'] ?? 'KHROMA Operadora';
const SUPPORT_NAME = process.env['SEED_SUPPORT_NAME'] ?? 'Suporte KHROMA';
const MIN_PASSWORD_LENGTH = 8;

function requireEnv(name: string, value: string | undefined): string {
  if (value === undefined || value.trim().length === 0) {
    throw new Error(`Variável de ambiente ausente: ${name}. Defina no .env antes de rodar o seed.`);
  }
  return value.trim();
}

async function ensureOperatorOrganization(
  tx: TenantTransaction,
): Promise<{ id: string; name: string }> {
  return tx.organization.upsert({
    where: {
      kind_name: {
        kind: 'OPERADORA',
        name: OPERATOR_NAME,
      },
    },
    update: {},
    create: {
      name: OPERATOR_NAME,
      kind: 'OPERADORA',
    },
    select: { id: true, name: true },
  });
}

async function main(): Promise<void> {
  const email = requireEnv('SEED_SUPPORT_EMAIL', process.env['SEED_SUPPORT_EMAIL']).toLowerCase();
  const password = requireEnv('SEED_SUPPORT_PASSWORD', process.env['SEED_SUPPORT_PASSWORD']);

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_SUPPORT_PASSWORD deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`);
  }

  const passwordHash = await createPasswordHash(password);

  const summary = await executeOperatorTransaction(async (tx) => {
    const organization = await ensureOperatorOrganization(tx);

    const existingUser = await tx.user.findUnique({
      where: { email },
      select: { role: true, organizationId: true },
    });

    if (existingUser !== null && existingUser.role !== 'SUPORTE') {
      throw new Error(
        `${email} já existe com papel ${existingUser.role}. O seed não altera papel de usuário existente.`,
      );
    }

    await tx.user.upsert({
      where: { email },
      update: {},
      create: {
        organizationId: organization.id,
        email,
        fullName: SUPPORT_NAME,
        passwordHash,
        role: 'SUPORTE',
        status: 'ACTIVE',
        mfaEnabled: false,
      },
      select: { id: true, role: true, organizationId: true },
    });

    const existingDeadline = await tx.supportDeadlineConfig.findFirst({ select: { id: true } });
    if (existingDeadline === null) {
      await tx.supportDeadlineConfig.create({
        data: { version: 1, contestationDays: 5, minDaysBeforeDue: 3, validFrom: new Date('2026-01-01T00:00:00.000Z') },
      });
    }
    await tx.organization.updateMany({
      where: { kind: 'PARCEIRA', settlementDay: null, deletedAt: null, users: { some: { role: 'INTEGRADOR' } } },
      data: { settlementDay: 10 },
    });

    return { organization, userCreated: existingUser === null };
  });

  const state = summary.userCreated ? 'criado' : 'já existia — preservado';
  process.stdout.write(
    `Seed concluído.\n` +
      `  organização: "${summary.organization.name}" (${summary.organization.id})\n` +
      `  SUPORTE:     ${email} — ${state}\n` +
      `  MFA:         pendente — habilitar no primeiro acesso\n`,
  );
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Seed falhou: ${message}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
