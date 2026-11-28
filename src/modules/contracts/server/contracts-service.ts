import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { maskDocument } from '@/lib/mask';
import type { Session } from '@/server/session';
import {
  findCurrentLicensePrice,
} from '@/modules/catalog/domain/catalog-rules';
import {
  getDueDayValidationError,
  getEnableValidationError,
} from '@/modules/contracts/domain/contracts-rules';
import { checkHardwareServiceCompatibility } from '@/modules/contracts/domain/contract-hardware-services-rules';
import {
  CRM_APP_SERVICE_CODE,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { randomUUID } from 'node:crypto';
import {
  createContractItemInputSchema,
  createConsumerAccountInputSchema,
  deleteContractItemInputSchema,
  requestNonKhromaEquipmentInputSchema,
  setAssetStatusInputSchema,
  updateContractItemInputSchema,
  updateDueDayInputSchema,
} from '@/modules/contracts/types';

/**
 * Painel do Integrador (Sprints C e D, §6.4): contas de consumidor final,
 * ativos vinculados (fato gerador da licença), liga/desliga e vencimento de
 * livre escolha (D-25).
 *
 * Isolamento: RLS por organization_id (tenant do integrador) — cada integrador
 * enxerga somente as suas contas. Toda escrita é auditada com before/after.
 * Ligar exige preço vigente do produto (Sprint D: licença sem preço recusada).
 */

/** Painel é exclusivo do Integrador (escopo INTEGRADOR). */
function assertIntegratorScope(session: Session): void {
  if (session.scope !== 'INTEGRADOR') {
    throw new ForbiddenError('Painel exclusivo do Integrador.');
  }
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

export async function listIntegratorPanel(session: Session) {
  assertAuthorized(session, 'conta:read');
  assertIntegratorScope(session);

  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const [accounts, products] = await Promise.all([
      tx.consumerAccount.findMany({
        where: { organizationId: session.organizationId, deletedAt: null },
        orderBy: { name: 'asc' },
        include: {
          items: {
            orderBy: { createdAt: 'asc' },
            where: { deletedAt: null },
            include: {
              equipmentCombo: { select: { id: true, name: true } },
              product: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  isHardware: true,
                  active: true,
                  licensePrices: { orderBy: { validFrom: 'desc' } },
                },
              },
            },
          },
        },
      }),
      tx.product.findMany({
        where: { deletedAt: null, active: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          isHardware: true,
          hasComodato: true,
          licensePrices: { orderBy: { validFrom: 'desc' } },
          hardwareServiceLinks: {
            select: {
              kind: true,
              service: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  active: true,
                  licensePrices: { orderBy: { validFrom: 'desc' } },
                },
              },
            },
          },
        },
      }),
    ]);

    return { accounts, products };
  });
}

/** Produtos ativos do catálogo disponíveis para vincular a contas. */
export async function listAvailableProducts(session: Session) {
  const perm = session.role === 'GESTOR' ? 'config:read' : 'conta:read';
  assertAuthorized(session, perm);

  return executeTenantTransaction(session, perm, async (tx) => {
    return tx.product.findMany({
      where: { deletedAt: null, active: true },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true },
    });
  });
}

// ---------------------------------------------------------------------------
// Conta do consumidor final
// ---------------------------------------------------------------------------

type InitialConsumerProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly active: boolean;
  readonly deletedAt: Date | null;
  readonly licensePrices: readonly {
    readonly validFrom: Date;
    readonly validTo: Date | null;
    readonly amount: { toString(): string };
  }[];
};

function assertInitialConsumerProduct(
  product: InitialConsumerProduct | null,
): asserts product is InitialConsumerProduct {
  if (!product || !product.active || product.deletedAt !== null) {
    throw new ValidationError('O produto não está aprovado e ativo no catálogo.');
  }
  if (product.code === CRM_APP_SERVICE_CODE) {
    throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
  }
}

function assertInitialProductHasPrice(
  product: InitialConsumerProduct,
  enabled: boolean,
  now: Date,
): void {
  if (enabled && findCurrentLicensePrice(product.licensePrices, now) === null) {
    throw new ValidationError(
      `O equipamento "${product.name}" não possui preço de licença vigente e não pode ser habilitado.`,
    );
  }
}

async function createInitialConsumerAsset(
  tx: TenantTransaction,
  session: Session,
  accountId: string,
  input: {
    readonly productId?: string;
    readonly serialNumber?: string;
    readonly productDescription?: string;
    readonly initialAssetStatus?: 'LIGADO' | 'DESLIGADO';
  },
) {
  if (!input.productId) return null;

  const product = await tx.product.findUnique({
    where: { id: input.productId },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      active: true,
      deletedAt: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  assertInitialConsumerProduct(product);

  const trimmedSn = input.serialNumber?.trim() || null;
  await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

  const isLigado = input.initialAssetStatus === 'LIGADO';
  assertInitialProductHasPrice(product, isLigado, new Date());

  if (trimmedSn && tx.equipmentInventory) {
    await tx.equipmentInventory.updateMany({
      where: { serialNumber: trimmedSn, assignedOrgId: session.organizationId },
      data: { currentConsumerAccountId: accountId, status: 'INSTALADO', installedAt: new Date() },
    });
  }

  return tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId: accountId,
      productId: product.id,
      description: input.productDescription?.trim() || `${product.code} — ${product.name}`,
      serialNumber: trimmedSn,
      status: isLigado ? 'LIGADO' : 'DESLIGADO',
      enabledAt: isLigado ? new Date() : null,
    },
  });
}

const toOpt = (val?: string) => val || null;

function buildConsumerAccountData(
  organizationId: string,
  input: ReturnType<typeof createConsumerAccountInputSchema.parse>,
) {
  const docDigits = (input.document ?? '').replace(/\D/g, '');
  const personType = docDigits.length === 14 ? 'PJ' : docDigits.length === 11 ? 'PF' : null;
  const pj = personType === 'PJ';

  return {
    organizationId,
    name: input.name,
    kind: input.kind,
    dueDay: input.dueDay,
    personType,
    document: toOpt(input.document),
    cep: toOpt(input.cep),
    addressNumber: toOpt(input.addressNumber),
    phone: toOpt(input.phone),
    email: toOpt(input.email),
    responsibleName: pj ? toOpt(input.responsibleName) : null,
    responsibleCpf: pj ? toOpt(input.responsibleCpf) : null,
    responsibleEmail: pj ? toOpt(input.responsibleEmail) : null,
    responsiblePhone: pj ? toOpt(input.responsiblePhone) : null,
    responsibleRole: pj ? toOpt(input.responsibleRole) : null,
  };
}

export async function createConsumerAccount(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = createConsumerAccountInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para conta de consumidor final.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  const dueDayError = getDueDayValidationError(input.dueDay);
  if (dueDayError !== null) {
    throw new ValidationError(dueDayError, { dueDay: [dueDayError] });
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.create({
      data: buildConsumerAccountData(session.organizationId, input),
    });

    const initialItem = await createInitialConsumerAsset(tx, session, account.id, input);
    await reconcileConsumerAccountCrmService(tx, session, account.id);

    if (input.leadId) {
      await tx.lead.update({
        where: { id: input.leadId },
        data: {
          status: 'CONVERTED',
          events: {
            create: {
              action: 'CONVERTED_TO_CONSUMER_ACCOUNT',
              actorId: session.userId,
              details: {
                consumerAccountId: account.id,
                consumerAccountName: account.name,
                document: input.document ? maskDocument(input.document) : null,
                hasInitialProduct: initialItem !== null,
              },
            },
          },
        },
      });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_CONSUMER_ACCOUNT',
      entityType: 'ConsumerAccount',
      entityId: account.id,
      after: {
        name: account.name,
        kind: account.kind,
        dueDay: account.dueDay,
        document: input.document ? maskDocument(input.document) : null,
        initialItemId: initialItem?.id ?? null,
        leadId: input.leadId ?? null,
      },
    });

    return account;
  });
}

/** Altera o dia de vencimento: livre escolha do integrador, auditada (D-25). */
export async function updateDueDay(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = updateDueDayInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para vencimento.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  const dueDayError = getDueDayValidationError(input.dueDay);
  if (dueDayError !== null) {
    throw new ValidationError(dueDayError, { dueDay: [dueDayError] });
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true, dueDay: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const updated = await tx.consumerAccount.update({
      where: { id: account.id },
      data: { dueDay: input.dueDay },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONSUMER_ACCOUNT',
      entityType: 'ConsumerAccount',
      entityId: account.id,
      before: { name: account.name, dueDay: account.dueDay },
      after: { name: account.name, dueDay: updated.dueDay },
    });

    return updated;
  });
}

// ---------------------------------------------------------------------------
// Ativos vinculados (fato gerador da licença)
// ---------------------------------------------------------------------------

/** Hardware exige S/N informado e não licenciado em outro cliente. */
export async function assertHardwareSerialAvailable(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean },
  serialNumber: string | null,
  organizationId?: string,
): Promise<void> {
  if (!product.isHardware) return;

  if (!serialNumber) {
    throw new ValidationError('O Número de Série (S/N) é obrigatório para equipamentos físicos.', {
      serialNumber: ['Informe o Número de Série (S/N) do equipamento.'],
    });
  }

  if (tx.equipmentInventory && organizationId) {
    const inv = await tx.equipmentInventory.findUnique({
      where: { serialNumber },
      select: { assignedOrgId: true, status: true },
    });
    if (inv) {
      if (inv.assignedOrgId !== organizationId) {
        throw new ValidationError(
          `O Número de Série (S/N) "${serialNumber}" não está consignado à sua organização de integrador.`,
          { serialNumber: ['Equipamento não consignado ao seu integrador.'] },
        );
      }
      if (inv.status === 'RMA_DEFEITO' || inv.status === 'BAIXADO') {
        throw new ValidationError(
          `O Número de Série (S/N) "${serialNumber}" está inativo ou baixado por defeito (RMA).`,
          { serialNumber: ['Equipamento baixado por RMA.'] },
        );
      }
    }
  }

  const duplicateAsset = await tx.contractItem.findFirst({
    where: { serialNumber, status: 'LIGADO' },
    include: {
      consumerAccount: { select: { name: true } },
      product: { select: { name: true } },
    },
  });
  if (duplicateAsset) {
    throw new ValidationError(
      `O Número de Série (S/N) "${serialNumber}" já está ativo no cliente "${duplicateAsset.consumerAccount.name}" (${duplicateAsset.product.name}).`,
      { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
    );
  }
}

/** Cria os serviços ligados como filhos do ativo recém-criado. */
async function createLinkedServices(
  tx: TenantTransaction,
  session: Session,
  account: { readonly id: string },
  product: { readonly name: string },
  asset: { readonly id: string },
  serialNumber: string | null,
  serviceIds: readonly string[] | undefined,
  isLigado: boolean,
  now: Date,
): Promise<void> {
  if (serviceIds === undefined || serviceIds.length === 0) return;

  for (const serviceId of serviceIds) {
    const service = await tx.product.findFirst({
      where: { id: serviceId, deletedAt: null, active: true },
      select: {
        id: true,
        code: true,
        name: true,
        licensePrices: { orderBy: { validFrom: 'desc' } },
      },
    });
    if (!service || service.code === CRM_APP_SERVICE_CODE) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }

    const servicePrice = findCurrentLicensePrice(service.licensePrices, now);
    const canEnable = isLigado && servicePrice !== null;
    await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: service.id,
        parentItemId: asset.id,
        description: `Serviço ${service.name} (vinculado a ${product.name} S/N: ${serialNumber ?? 'N/A'})`,
        status: canEnable ? 'LIGADO' : 'DESLIGADO',
        enabledAt: canEnable ? now : null,
        disabledAt: canEnable ? null : now,
      },
    });
  }
}

async function assertAccountHasEquipmentForStandaloneService(
  tx: TenantTransaction,
  product: { readonly isHardware: boolean },
  parentItemId?: string,
  accountId?: string,
): Promise<void> {
  if (product.isHardware || parentItemId || !accountId) return;

  const hasEquipment = await tx.contractItem.findFirst({
    where: {
      consumerAccountId: accountId,
      parentItemId: null,
      deletedAt: null,
      product: { is: { isHardware: true, active: true, deletedAt: null } },
    },
    select: { id: true },
  });
  if (!hasEquipment) {
    throw new ValidationError(
      'Não é possível vincular serviços a um consumidor sem equipamentos físicos instalados.',
      { productId: ['Consumidor sem equipamentos instalados. Instale um equipamento antes de vincular serviços.'] },
    );
  }
}

export async function assertHardwareCompatibleServices(
  tx: TenantTransaction,
  product: { readonly id: string; readonly isHardware: boolean },
  serviceIds?: readonly string[],
): Promise<void> {
  if (!product.isHardware || !serviceIds || serviceIds.length === 0) return;

  const allowedLinks = await tx.productServiceLink.findMany({
    where: { hardwareId: product.id },
    select: { serviceId: true },
  });
  const allowedServiceIds = allowedLinks.map((link) => link.serviceId);
  const check = checkHardwareServiceCompatibility(allowedServiceIds, serviceIds);
  if (!check.isValid) {
    throw new ValidationError(
      'Um ou mais serviços selecionados não pertencem ao cardápio homologado pelo Suporte para este equipamento.',
      { serviceIds: ['Serviço não homologado no cardápio deste equipamento.'] },
    );
  }
}

async function assertParentItemValid(
  tx: TenantTransaction,
  product: { readonly id: string; readonly name: string },
  parentItemId: string | undefined,
  accountId: string,
  desiredStatus: 'LIGADO' | 'DESLIGADO',
): Promise<void> {
  if (!parentItemId) return;

  const parent = await tx.contractItem.findFirst({
    where: { id: parentItemId, consumerAccountId: accountId },
    select: {
      id: true,
      productId: true,
      status: true,
      product: { select: { isHardware: true, active: true } },
    },
  });
  if (parent === null) {
    throw new ValidationError('Equipamento pai selecionado não encontrado nesta conta.');
  }
  if (desiredStatus === 'LIGADO' && (parent.status !== 'LIGADO' || !parent.product.active)) {
    throw new ValidationError('Ative primeiro o equipamento associado a este serviço.', {
      parentItemId: ['O serviço só pode ser ativado com o equipamento pai ativo e aprovado.'],
    });
  }

  if (parent.product?.isHardware) {
    const link = await tx.productServiceLink.findFirst({
      where: { hardwareId: parent.productId, serviceId: product.id },
      select: { id: true },
    });
    if (link === null) {
      throw new ValidationError(
        `O serviço "${product.name}" não está homologado no cardápio do equipamento pai selecionado.`,
        { productId: ['Serviço não homologado no cardápio do equipamento pai.'] },
      );
    }
  }

  const duplicateChild = await tx.contractItem.findFirst({
    where: { parentItemId: parent.id, productId: product.id, deletedAt: null },
    select: { id: true },
  });
  if (duplicateChild !== null) {
    throw new ValidationError(
      `O serviço "${product.name}" já está associado a este equipamento nesta conta.`,
      { productId: ['Serviço já vinculado a este equipamento.'] },
    );
  }
}

export async function createContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = createContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const product = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        isHardware: true,
        active: true,
        licensePrices: { orderBy: { validFrom: 'desc' } },
      },
    });
    if (product === null) throw new NotFoundError('Produto não encontrado.');
    if (product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (!product.active) {
      throw new ValidationError('O produto não está aprovado e ativo no catálogo.', {
        productId: ['Selecione um produto aprovado e ativo.'],
      });
    }

    const trimmedSn = input.serialNumber?.trim() || null;
    await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

    if (trimmedSn && tx.equipmentInventory) {
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: trimmedSn, assignedOrgId: session.organizationId },
        data: { currentConsumerAccountId: input.consumerAccountId, status: 'INSTALADO', installedAt: new Date() },
      });
    }

    const isLigado = input.status === 'LIGADO';
    const now = new Date();
    const currentPrice = findCurrentLicensePrice(product.licensePrices, now);
    if (isLigado && currentPrice === null) {
      throw new ValidationError(
        `O equipamento "${product.name}" não possui preço de licença vigente cadastrado pelo Suporte e não pode ser habilitado no momento.`,
        { productId: ['Produto sem preço de licença vigente no catálogo.'] },
      );
    }

    await assertAccountHasEquipmentForStandaloneService(tx, product, input.parentItemId, account.id);
    await assertHardwareCompatibleServices(tx, product, input.serviceIds);
    await assertParentItemValid(tx, product, input.parentItemId, account.id, input.status);

    const asset = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        parentItemId: input.parentItemId ?? null,
        description: input.description,
        serialNumber: trimmedSn,
        status: isLigado ? 'LIGADO' : 'DESLIGADO',
        enabledAt: isLigado ? now : null,
        disabledAt: isLigado ? null : now,
      },
    });

    await createLinkedServices(
      tx,
      session,
      account,
      product,
      asset,
      trimmedSn,
      input.serviceIds,
      isLigado,
      now,
    );

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      after: {
        consumerAccountId: account.id,
        productCode: product.code,
        description: asset.description,
        serialNumber: asset.serialNumber,
        status: asset.status,
      },
    });

    return asset;
  });
}

/**
 * Liga/desliga o licenciamento do ativo em um clique.
 * LIGADO entra no faturamento e é liberado; DESLIGADO não é cobrado nem
 * liberado. Ligar exige preço vigente do produto (Sprint D).
 */
export async function setAssetStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = setAssetStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para licença.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true, active: true, licensePrices: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null) {
      throw new ConflictError('Um equipamento já substituído não pode ser reativado.');
    }
    if (input.status === 'LIGADO' && asset.parentItemId !== null) {
      const parent = await tx.contractItem.findFirst({
        where: {
          id: asset.parentItemId,
          consumerAccountId: asset.consumerAccountId,
          deletedAt: null,
          status: 'LIGADO',
          product: { is: { active: true, deletedAt: null } },
        },
        select: { id: true },
      });
      if (parent === null) {
        throw new ValidationError('Ative primeiro o equipamento associado a este serviço.', {
          status: ['O serviço só pode ser ativado com o equipamento pai ativo e aprovado.'],
        });
      }
    }
    if (input.status === 'LIGADO' && !asset.product.active) {
      throw new ValidationError('O produto ainda não está aprovado e ativo no catálogo.', {
        status: ['Aguarde a aprovação do produto pelo Suporte.'],
      });
    }

    const hasCurrentPrice =
      findCurrentLicensePrice(asset.product.licensePrices, new Date()) !== null;

    const stateError = getEnableValidationError({
      currentStatus: asset.status,
      desiredStatus: input.status,
      hasCurrentPrice,
    });
    if (stateError !== null) {
      throw new ValidationError(stateError, { status: [stateError] });
    }

    const now = new Date();
    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data:
        input.status === 'LIGADO'
          ? { status: 'LIGADO', enabledAt: now, disabledAt: null }
          : { status: 'DESLIGADO', disabledAt: now },
    });
    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId, now);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.status === 'LIGADO' ? 'ENABLE_CONTRACT_ASSET' : 'DISABLE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: { status: asset.status },
      after: { status: updated.status, productCode: asset.product.code, at: now },
    });

    return updated;
  });
}

/**
 * Edita informações cadastrais do item (descrição/local e número de série).
 * Valida unicidade de S/N se for hardware e estiver LIGADO.
 */
export async function updateContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = updateContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para edição do ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true } },
        consumerAccount: { select: { id: true, name: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }

    const trimmedSn = input.serialNumber?.trim() || null;
    if (asset.product.isHardware) {
      if (!trimmedSn && asset.status === 'LIGADO') {
        throw new ValidationError('O Número de Série (S/N) é obrigatório para equipamentos físicos com licença ligada.', {
          serialNumber: ['Informe o Número de Série (S/N) do equipamento.'],
        });
      }

      if (trimmedSn) {
        const duplicateAsset = await tx.contractItem.findFirst({
          where: {
            serialNumber: trimmedSn,
            status: 'LIGADO',
            id: { not: asset.id },
          },
          include: {
            consumerAccount: { select: { name: true } },
            product: { select: { name: true } },
          },
        });
        if (duplicateAsset) {
          throw new ValidationError(
            `O Número de Série (S/N) "${trimmedSn}" já está ativo no cliente "${duplicateAsset.consumerAccount.name}" (${duplicateAsset.product.name}).`,
            { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
          );
        }
      }
    }

    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data: {
        description: input.description,
        serialNumber: trimmedSn,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: {
        description: asset.description,
        serialNumber: asset.serialNumber,
      },
      after: {
        description: updated.description,
        serialNumber: updated.serialNumber,
        productCode: asset.product.code,
      },
    });

    return updated;
  });
}

/**
 * Remove/desvincula definitivamente um equipamento ou serviço de um consumidor.
 * Se o item possuir serviços acoplados (childServices), remove-os em cascata.
 */
export async function deleteContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = deleteContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para remoção do ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await tx.contractItem.findFirst({
      where: { id: input.itemId, organizationId: session.organizationId },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        childServices: {
          select: { id: true, description: true, productId: true },
        },
        replacedFromItem: { select: { id: true } },
      },
    });
    if (asset === null) throw new NotFoundError('Ativo não encontrado.');
    if (asset.product.code === CRM_APP_SERVICE_CODE) {
      throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
    }
    if (asset.replacedByItemId !== null || asset.replacedFromItem !== null) {
      throw new ConflictError('O equipamento possui histórico de substituição e não pode ser removido.');
    }

    // Remove serviços filhos acoplados primeiro se houver
    if (asset.childServices.length > 0) {
      await tx.contractItem.deleteMany({
        where: { parentItemId: asset.id },
      });
    }

    // Remove o ativo principal
    await tx.contractItem.delete({
      where: { id: asset.id },
    });

    // Se o ativo excluído era um equipamento com número de série, devolve para o estoque consignado do integrador
    if (asset.serialNumber && tx.equipmentInventory) {
      await tx.equipmentInventory.updateMany({
        where: {
          serialNumber: asset.serialNumber,
          assignedOrgId: session.organizationId,
        },
        data: {
          status: 'CONSIGNADO_INTEGRADOR',
          currentConsumerAccountId: null,
          installedAt: null,
        },
      });
    }

    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'DELETE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      before: {
        consumerAccountId: asset.consumerAccountId,
        consumerAccountName: asset.consumerAccount.name,
        productId: asset.productId,
        productCode: asset.product.code,
        description: asset.description,
        serialNumber: asset.serialNumber,
        status: asset.status,
        childServicesCount: asset.childServices.length,
      },
      after: {
        deleted: true,
      },
    });

    return { id: asset.id, removedChildCount: asset.childServices.length };
  });
}

// ---------------------------------------------------------------------------
// Auditoria (append-only, com before/after)
// ---------------------------------------------------------------------------

/**
 * Integrador submete um novo equipamento Não Khroma (hardware de terceiros)
 * para homologação e precificação pelo SUPORTE.
 * O produto nasce inativo (active: false) e o item vinculado nasce DESLIGADO.
 */
export async function requestNonKhromaEquipment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = requestNonKhromaEquipmentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para equipamento Não Khroma.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: {
        id: input.consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
      },
      select: { id: true, name: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    // Gera código único prefixado com EXT-
    const rawSuggested =
      input.suggestedCode?.trim() ||
      `EXT-${input.manufacturer.slice(0, 4)}-${randomUUID().slice(0, 4)}`;
    const sanitizedCode = rawSuggested.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);

    let code = sanitizedCode;
    const existing = await tx.product.findUnique({
      where: { code },
      select: { id: true },
    });
    if (existing !== null) {
      code = `${sanitizedCode.slice(0, 30)}-${randomUUID().slice(0, 4)}`.toUpperCase();
    }

    const product = await tx.product.create({
      data: {
        code,
        name: `${input.name} (${input.manufacturer})`,
        description:
          input.description?.trim() ||
          `Equipamento de terceiros enviado pelo integrador para homologação. Fabricante: ${input.manufacturer}`,
        active: false, // Inativo até aprovação e precificação do SUPORTE
        isHardware: true,
        hasComodato: false,
        comodatoMonths: null,
      },
    });

    const createdItem = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        description: `${input.installationLocation} — ${input.name} [Aguardando Homologação Suporte]`,
        serialNumber: input.serialNumber?.trim() || null,
        status: 'DESLIGADO',
        disabledAt: new Date(),
      },
    });

    if (input.serviceId) {
      const srv = await tx.product.findFirst({
        where: { id: input.serviceId, deletedAt: null },
        select: { id: true, code: true, name: true },
      });
      if (srv) {
        await tx.contractItem.create({
          data: {
            organizationId: session.organizationId,
            consumerAccountId: account.id,
            productId: srv.id,
            parentItemId: createdItem.id,
            description: `Serviço ${srv.name} (vinculado a ${input.name} S/N: ${input.serialNumber?.trim() || 'N/A'})`,
            status: 'DESLIGADO',
            disabledAt: new Date(),
          },
        });
      }
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REQUEST_NON_KHROMA_EQUIPMENT_APPROVAL',
      entityType: 'Product',
      entityId: product.id,
      after: {
        productId: product.id,
        code: product.code,
        name: product.name,
        manufacturer: input.manufacturer,
        consumerAccountId: account.id,
        contractItemId: createdItem.id,
        serialNumber: createdItem.serialNumber,
        installationLocation: input.installationLocation,
      },
    });

    return { product, contractItem: createdItem };
  });
}
