import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { encryptField, hashDocument } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import {
  createCompanyInputSchema,
  updateCompanyInputSchema,
  type ParticipationActor,
} from '@/modules/catalog/types';

/**
 * Empresas responsáveis (SPE) e vínculo com produtos (Sprint B, §6.1).
 * Documento protegido: criptografia em repouso e hash anti-duplicidade.
 * Toda escrita é auditada com before/after.
 */

const DUPLICATE_COMPANY_DOCUMENT_MESSAGE = 'CNPJ já cadastrado para outra empresa responsável.';

function toValidationError(message: string, details?: Record<string, string[]>): ValidationError {
  return new ValidationError(message, details);
}

// ---------------------------------------------------------------------------
// Empresas responsáveis (SPE)
// ---------------------------------------------------------------------------

async function replacePreviousCompanyLink(
  tx: TenantTransaction,
  session: Session,
  productId: string,
  newCompanyId: string,
  confirmReplacement?: boolean,
) {
  const existingLink = await tx.productCompanyLink.findFirst({
    where: { productId, validTo: null },
    include: { company: { select: { name: true } }, product: { select: { name: true } } },
    orderBy: { validFrom: 'desc' },
  });

  if (existingLink === null) return;

  if (existingLink.companyId === newCompanyId) {
    const now = new Date();
    await tx.productCompanyLink.update({
      where: { id: existingLink.id },
      data: { validTo: now },
    });
    return;
  }

  if (!confirmReplacement) {
    throw toValidationError(
      `O produto ${existingLink.product.name} já possui a empresa ${existingLink.company.name} como fornecedora vigente. Confirme a substituição e encerramento da vigência anterior para prosseguir.`,
      { confirmReplacement: ['Confirmação de substituição do fornecedor anterior é obrigatória.'] },
    );
  }

  const now = new Date();
  await tx.productCompanyLink.update({
    where: { id: existingLink.id },
    data: { validTo: now },
  });

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'END_PRODUCT_LINK_REPLACEMENT',
    entityType: 'ProductCompanyLink',
    entityId: existingLink.id,
    before: { companyId: existingLink.companyId, validTo: null },
    after: { validTo: now, replacedByCompanyId: newCompanyId },
  });
}

async function attachCompanyProductLink(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: {
    productId?: string;
    repassAmount?: number;
    speShareAmount?: number;
    confirmReplacement?: boolean;
  },
) {
  if (!input.productId) return;

  await replacePreviousCompanyLink(
    tx,
    session,
    input.productId,
    companyId,
    input.confirmReplacement,
  );

  const now = new Date();
  const link = await tx.productCompanyLink.create({
    data: {
      productId: input.productId,
      companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: now,
    },
  });

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'LINK_PRODUCT_COMPANY_ON_CREATE',
    entityType: 'ProductCompanyLink',
    entityId: link.id,
    after: { productId: input.productId, companyId, repassAmount: input.repassAmount ?? 0 },
  });

  if (input.speShareAmount !== undefined && input.speShareAmount > 0) {
    const currentPrice = await tx.licensePrice.findFirst({
      where: { productId: input.productId, validTo: null },
      orderBy: { validFrom: 'desc' },
    });
    const priceAmount = currentPrice ? Number(currentPrice.amount) : 0;
    const effectivePercent =
      priceAmount > 0
        ? Math.min(100, Math.round((input.speShareAmount / priceAmount) * 10000) / 100)
        : 0;

    const openSpeRule = await tx.productParticipation.findFirst({
      where: { productId: input.productId, actor: 'SPE', validTo: null },
      orderBy: { validFrom: 'desc' },
    });

    if (openSpeRule !== null) {
      await tx.productParticipation.update({
        where: { id: openSpeRule.id },
        data: {
          shareAmount: input.speShareAmount,
          sharePercent: effectivePercent,
          status: 'APROVADA',
        },
      });
    } else {
      await tx.productParticipation.create({
        data: {
          productId: input.productId,
          actor: 'SPE',
          role: 'SPE responsável',
          shareAmount: input.speShareAmount,
          sharePercent: effectivePercent,
          status: 'APROVADA',
          validFrom: now,
        },
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Vinculação empresa × produto (compartilhado por criação e edição)
// ---------------------------------------------------------------------------

type CompanyProductLinkInput = {
  readonly createNewProduct?: boolean;
  readonly productId?: string;
  readonly confirmReplacement?: boolean;
  readonly productCode?: string;
  readonly productName?: string;
  readonly productDescription?: string;
  readonly isHardware?: boolean;
  readonly hasComodato?: boolean;
  readonly comodatoMonths?: number;
  readonly priceAmount?: number;
  readonly repassAmount?: number;
  readonly speShareAmount?: number;
  readonly gestorRepassAmount?: number;
  readonly suporteRepassAmount?: number;
};

/** Repasses por ator (SPE, Gestor, Suporte) no produto criado pela empresa. */
async function createActorRepasses(
  tx: TenantTransaction,
  productId: string,
  priceBase: number,
  validFrom: Date,
  input: CompanyProductLinkInput,
): Promise<void> {
  const repasses: readonly { actor: ParticipationActor; role: string; amount?: number }[] = [
    { actor: 'SPE', role: 'SPE responsável', amount: input.speShareAmount },
    { actor: 'GESTOR', role: 'Gestor de carteira', amount: input.gestorRepassAmount },
    { actor: 'SUPORTE', role: 'Operadora Suporte', amount: input.suporteRepassAmount },
  ];

  for (const repasse of repasses) {
    if (repasse.amount === undefined || repasse.amount <= 0) continue;

    const effectivePercent =
      priceBase > 0 ? Math.min(100, Math.round((repasse.amount / priceBase) * 10000) / 100) : 0;
    await tx.productParticipation.create({
      data: {
        productId,
        actor: repasse.actor,
        role: repasse.role,
        shareAmount: repasse.amount,
        sharePercent: effectivePercent,
        status: 'APROVADA',
        validFrom,
      },
    });
  }
}

/** Cria o produto inline e o vincula à empresa, com repasses e auditoria. */
async function createInlineProductForCompany(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: CompanyProductLinkInput,
): Promise<void> {
  if (!input.productCode || !input.productName) {
    throw toValidationError('Código e nome do produto são obrigatórios para novo produto.', {
      productCode: !input.productCode ? ['Código do produto é obrigatório.'] : [],
      productName: !input.productName ? ['Nome do produto é obrigatório.'] : [],
    });
  }

  const existingProd = await tx.product.findUnique({
    where: { code: input.productCode.toUpperCase() },
    select: { id: true },
  });
  if (existingProd !== null) {
    throw new ConflictError('Código de produto já cadastrado.');
  }

  const product = await tx.product.create({
    data: {
      code: input.productCode.toUpperCase(),
      name: input.productName,
      description: input.productDescription ?? null,
      isHardware: input.isHardware ?? false,
      hasComodato: input.hasComodato ?? false,
      comodatoMonths: input.comodatoMonths ?? null,
    },
  });

  const now = new Date();
  if (input.priceAmount !== undefined && input.priceAmount > 0) {
    await tx.licensePrice.create({
      data: { productId: product.id, amount: input.priceAmount, validFrom: now },
    });
  }

  const link = await tx.productCompanyLink.create({
    data: {
      productId: product.id,
      companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: now,
    },
  });

  await createActorRepasses(tx, product.id, input.priceAmount ?? 0, now, input);

  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CREATE_PRODUCT_WITH_COMPANY',
    entityType: 'Product',
    entityId: product.id,
    after: {
      code: product.code,
      name: product.name,
      companyId,
      linkId: link.id,
      repassAmount: input.repassAmount ?? 0,
    },
  });
}

/** Encerra a vigência do vínculo aberto entre produto e empresa. */
async function unlinkCompanyProduct(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  unlinkProductId: string,
): Promise<void> {
  const openLink = await tx.productCompanyLink.findFirst({
    where: { productId: unlinkProductId, companyId, validTo: null },
  });
  if (openLink === null) return;

  const now = new Date();
  await tx.productCompanyLink.update({
    where: { id: openLink.id },
    data: { validTo: now },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'END_PRODUCT_LINK',
    entityType: 'ProductCompanyLink',
    entityId: openLink.id,
    before: { validTo: null },
    after: { validTo: now },
  });
}

/** Produto inline ou vínculo com produto existente, conforme o formulário. */
async function linkCompanyProducts(
  tx: TenantTransaction,
  session: Session,
  companyId: string,
  input: CompanyProductLinkInput,
): Promise<void> {
  if (input.createNewProduct) {
    await createInlineProductForCompany(tx, session, companyId, input);
    return;
  }
  if (input.productId) {
    await attachCompanyProductLink(tx, session, companyId, input);
  }
}

export async function createCompany(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:company:manage');

  const parsed = createCompanyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw toValidationError(
      'Dados inválidos para empresa responsável.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:company:manage', async (tx) => {
    const documentEncrypted = encryptField(input.document);
    const documentHash = hashDocument(input.document);

    const existing = await tx.responsibleCompany.findUnique({
      where: { documentHash },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError(DUPLICATE_COMPANY_DOCUMENT_MESSAGE);
    }

    let company;
    try {
      company = await tx.responsibleCompany.create({
        data: { name: input.name, documentEncrypted, documentHash },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError(DUPLICATE_COMPANY_DOCUMENT_MESSAGE);
      }
      throw error;
    }

    await linkCompanyProducts(tx, session, company.id, input);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_COMPANY',
      entityType: 'ResponsibleCompany',
      entityId: company.id,
      after: { name: company.name, active: company.active },
    });

    return company;
  });
}

export async function updateCompany(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:company:manage');

  const parsed = updateCompanyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw toValidationError(
      'Dados inválidos para atualizar empresa responsável.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:company:manage', async (tx) => {
    const existing = await tx.responsibleCompany.findFirst({
      where: { id: input.companyId, deletedAt: null },
    });
    if (existing === null) {
      throw new NotFoundError('Empresa responsável não encontrada.');
    }

    const updated = await tx.responsibleCompany.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    if (input.unlinkProductId) {
      await unlinkCompanyProduct(tx, session, existing.id, input.unlinkProductId);
    }

    await linkCompanyProducts(tx, session, existing.id, input);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_COMPANY',
      entityType: 'ResponsibleCompany',
      entityId: updated.id,
      before: { name: existing.name, active: existing.active },
      after: { name: updated.name, active: updated.active },
    });

    return updated;
  });
}

