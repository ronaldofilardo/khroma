import { revalidatePath } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError, UnauthorizedError, ValidationError } from '@/server/errors';
import { authenticateRequest } from '@/server/authenticate';
import { scopeFromRole, type Session } from '@/server/session';
import { createDelinquencyPolicy } from '@/modules/catalog/server/delinquency-policy-service';
import { createLicensePrice } from '@/modules/catalog/server/license-price-service';
import {
  approveParticipation,
  createParticipation,
  updateParticipation,
} from '@/modules/catalog/server/participation-service';
import {
  createProductLink,
  endProductLink,
} from '@/modules/catalog/server/product-link-service';
import {
  createFullProduct,
  updateFullProduct,
} from '@/modules/catalog/server/product-full-service';
import { createCompany, updateCompany } from '@/modules/catalog/server/company-service';
import {
  createFullProductAction,
  updateFullProductAction,
} from './actions/product-actions';
import { createCompanyAction, updateCompanyAction } from './actions/company-actions';
import { createProductLinkAction, endProductLinkAction } from './actions/link-actions';
import { createLicensePriceAction } from './actions/price-actions';
import {
  approveParticipationAction,
  createParticipationAction,
  updateParticipationAction,
} from './actions/participation-actions';
import { createDelinquencyPolicyAction } from './actions/policy-actions';

/**
 * Baseline de caracterização das server actions de configurações (R-15).
 * Captura o contrato FormData → payload de serviço e o FormState de retorno.
 */

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

vi.mock('@/server/authenticate', () => ({
  authenticateRequest: vi.fn(),
  tryAuthenticateRequest: vi.fn(),
}));

vi.mock('@/modules/catalog/server/company-service', () => ({
  createCompany: vi.fn(),
  updateCompany: vi.fn(),
}));

vi.mock('@/modules/catalog/server/product-full-service', () => ({
  createFullProduct: vi.fn(),
  updateFullProduct: vi.fn(),
}));

vi.mock('@/modules/catalog/server/license-price-service', () => ({
  createLicensePrice: vi.fn(),
}));

vi.mock('@/modules/catalog/server/delinquency-policy-service', () => ({
  createDelinquencyPolicy: vi.fn(),
}));

vi.mock('@/modules/catalog/server/participation-service', () => ({
  approveParticipation: vi.fn(),
  createParticipation: vi.fn(),
  updateParticipation: vi.fn(),
}));

vi.mock('@/modules/catalog/server/product-link-service', () => ({
  createProductLink: vi.fn(),
  endProductLink: vi.fn(),
}));

const SESSION: Session = {
  sessionId: 'session-test',
  userId: 'actor-1',
  organizationId: 'org-1',
  role: 'SUPORTE',
  scope: scopeFromRole('SUPORTE'),
  email: 'teste@khroma.app',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

type FormEntries = Readonly<Record<string, string | readonly string[]>>;

function buildForm(entries: FormEntries): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    if (typeof value === 'string') {
      formData.set(key, value);
    } else {
      for (const entry of value) formData.append(key, entry);
    }
  }
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(authenticateRequest).mockResolvedValue(SESSION);
});

describe('updateFullProductAction', () => {
  it('normaliza empresa vazia em null e filtra serviços associados', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
      companyId: '   ',
      priceAmount: ' 100,00 ',
      associatedServiceIds: [
        '77777777-7777-4777-8777-777777777777',
        '88888888-8888-4888-8888-888888888888',
      ],
    });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateFullProduct)).toHaveBeenCalledWith(SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
      description: undefined,
      isHardware: false,
      hasComodato: false,
      comodatoMonths: null,
      active: undefined,
      priceAmount: '100,00',
      companyId: null,
      repassAmount: undefined,
      gestorRepassAmount: undefined,
      speRepassAmount: undefined,
      suporteRepassAmount: undefined,
      associatedServiceIds: [
        '77777777-7777-4777-8777-777777777777',
        '88888888-8888-4888-8888-888888888888',
      ],
    });
    expect(result).toEqual({ ok: true, message: 'Produto e repasses atualizados com sucesso.' });
  });

  it('devolve a mensagem canônica da validação do serviço', async () => {
    vi.mocked(updateFullProduct).mockRejectedValueOnce(
      new ValidationError('Dados inválidos para produto.', { productId: ['ID inválido.'] }),
    );
    const formData = buildForm({ productId: 'x', name: 'Software Alpha' });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.message).toBe('Dados inválidos para produto.');
    expect(result.fieldErrors).toEqual({ productId: ['ID inválido.'] });
    expect(result.values).toEqual({ productId: 'x', name: 'Software Alpha' });
  });

  it('devolve falha de sessão quando a autenticação recusa', async () => {
    vi.mocked(authenticateRequest).mockRejectedValueOnce(new UnauthorizedError());
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      name: 'Software Alpha',
    });

    const result = await updateFullProductAction({ ok: false, message: '' }, formData);

    expect(result).toEqual({
      ok: false,
      message: 'Sessão ausente ou inválida.',
      values: { productId: '11111111-1111-4111-8111-111111111111', name: 'Software Alpha' },
    });
    expect(vi.mocked(updateFullProduct)).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe('createFullProductAction', () => {
  it('ignora comodato e repasse quando o produto não é hardware', async () => {
    const formData = buildForm({
      code: 'soft-1',
      name: 'Software Alpha',
      hasComodato: 'on',
      comodatoMonths: '24',
      repassAmount: '10,00',
    });

    const result = await createFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createFullProduct)).toHaveBeenCalledWith(SESSION, {
      code: 'soft-1',
      name: 'Software Alpha',
      description: undefined,
      isHardware: false,
      hasComodato: false,
      comodatoMonths: undefined,
      priceAmount: undefined,
      priceValidFrom: undefined,
      companyId: undefined,
      repassAmount: undefined,
      linkValidFrom: undefined,
      participationActor: undefined,
      participationRole: undefined,
      shareAmount: undefined,
      participationValidFrom: undefined,
      associatedServiceIds: [],
    });
    expect(result).toEqual({ ok: true, message: 'Produto completo cadastrado com sucesso.' });
  });

  it('mantém comodato e repasse quando o produto é hardware', async () => {
    const formData = buildForm({
      code: 'hw-9',
      name: 'Hardware Novo',
      isHardware: 'true',
      hasComodato: 'true',
      comodatoMonths: '24',
      repassAmount: '10,00',
      priceAmount: '100,00',
      priceValidFrom: '2026-12-01',
    });

    await createFullProductAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createFullProduct)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({
        isHardware: true,
        hasComodato: true,
        comodatoMonths: 24,
        repassAmount: '10,00',
        priceAmount: '100,00',
        priceValidFrom: '2026-12-01',
      }),
    );
  });
});

describe('createCompanyAction', () => {
  it('vincula produto existente e usa a mensagem simples', async () => {
    const formData = buildForm({
      name: 'Empresa SA',
      document: '11.222.333/0001-81',
      productId: '  11111111-1111-4111-8111-111111111111  ',
      confirmReplacement: 'on',
    });

    const result = await createCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createCompany)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({
        name: 'Empresa SA',
        document: '11.222.333/0001-81',
        productId: '11111111-1111-4111-8111-111111111111',
        confirmReplacement: true,
        createNewProduct: false,
        productCode: undefined,
      }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável cadastrada e vinculada com sucesso.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('usa a mensagem de produto inline quando createNewProduct é true', async () => {
    const formData = buildForm({
      name: 'Empresa SA',
      document: '11.222.333/0001-81',
      createNewProduct: 'true',
      productCode: 'hw-9',
      productName: 'Hardware Novo',
    });

    const result = await createCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createCompany)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({ createNewProduct: true, productCode: 'hw-9' }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável e novo produto cadastrados e vinculados com sucesso.',
    });
  });
});

describe('updateCompanyAction', () => {
  it('usa a mensagem simples quando não há vínculo novo', async () => {
    const formData = buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateCompany)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({
        companyId: '22222222-2222-4222-8222-222222222222',
        name: 'Empresa Renomeada',
        active: undefined,
        productId: undefined,
        unlinkProductId: undefined,
      }),
    );
    expect(result).toEqual({ ok: true, message: 'Empresa responsável atualizada com sucesso.' });
  });

  it('usa a mensagem de sincronização quando há produto vinculado', async () => {
    const formData = buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
      productId: '11111111-1111-4111-8111-111111111111',
      unlinkProductId: '99999999-9999-4999-8999-999999999999',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateCompany)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({
        productId: '11111111-1111-4111-8111-111111111111',
        unlinkProductId: '99999999-9999-4999-8999-999999999999',
      }),
    );
    expect(result).toEqual({
      ok: true,
      message: 'Empresa responsável e produtos vinculados com sucesso. Sincronizado com Catálogo.',
    });
  });

  it('propaga a recusa de substituição de fornecedor', async () => {
    vi.mocked(updateCompany).mockRejectedValueOnce(
      new ValidationError(
        'O produto Software Alpha já possui a empresa Fornecedor Antigo SA como fornecedora vigente.',
        { confirmReplacement: ['Confirmação de substituição obrigatória.'] },
      ),
    );
    const formData = buildForm({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });

    const result = await updateCompanyAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.fieldErrors).toEqual({ confirmReplacement: ['Confirmação de substituição obrigatória.'] });
    expect(result.values).toEqual({
      companyId: '22222222-2222-4222-8222-222222222222',
      name: 'Empresa Renomeada',
    });
  });
});

describe('createProductLinkAction', () => {
  it('passa repasse e vigência ao serviço', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      repassAmount: '10,00',
      validFrom: '2026-12-01',
    });

    const result = await createProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createProductLink)).toHaveBeenCalledWith(SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      repassAmount: '10,00',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Vínculo produto × empresa criado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite repasse quando o campo está ausente', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      companyId: '22222222-2222-4222-8222-222222222222',
      validFrom: '2026-12-01',
    });

    await createProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createProductLink)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({ repassAmount: undefined }),
    );
  });
});

describe('createLicensePriceAction', () => {
  it('passa produto, valor e vigência', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      amount: '99,90',
      validFrom: '2026-12-01',
    });

    const result = await createLicensePriceAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createLicensePrice)).toHaveBeenCalledWith(SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      amount: '99,90',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Preço de licença cadastrado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });
});

describe('createParticipationAction', () => {
  it('cria regra como RASCUNHO com a mensagem de aprovação', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'SPE',
      role: 'Fornecedor SPE',
      sharePercent: '10',
      validFrom: '2026-12-01',
    });

    const result = await createParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createParticipation)).toHaveBeenCalledWith(SESSION, {
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'SPE',
      role: 'Fornecedor SPE',
      shareAmount: undefined,
      sharePercent: '10',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({
      ok: true,
      message: 'Participação criada como RASCUNHO. Aprove para usá-la na divisão.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite parcela em R$ quando o campo está vazio', async () => {
    const formData = buildForm({
      productId: '11111111-1111-4111-8111-111111111111',
      actor: 'SPE',
      role: 'Fornecedor SPE',
      shareAmount: '',
      sharePercent: '10',
      validFrom: '2026-12-01',
    });

    await createParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createParticipation)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({ shareAmount: undefined, sharePercent: '10' }),
    );
  });
});

describe('approveParticipationAction', () => {
  it('aprova a regra informando o identificador como texto', async () => {
    const formData = buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
    });

    const result = await approveParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(approveParticipation)).toHaveBeenCalledWith(
      SESSION,
      '44444444-4444-4444-8444-444444444444',
    );
    expect(result).toEqual({
      ok: true,
      message: 'Participação aprovada e já utilizável na divisão de receita.',
    });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('devolve a falha do serviço preservando o formulário', async () => {
    vi.mocked(approveParticipation).mockRejectedValueOnce(
      new AppError('CONFLICT', 409, 'Participação já está aprovada.'),
    );
    const formData = buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
    });

    const result = await approveParticipationAction({ ok: false, message: '' }, formData);

    expect(result).toEqual({
      ok: false,
      message: 'Participação já está aprovada.',
      values: { participationId: '44444444-4444-4444-8444-444444444444' },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe('createDelinquencyPolicyAction', () => {
  it('passa dias e vigência ao serviço', async () => {
    const formData = buildForm({
      blockAfterDays: '5',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });

    const result = await createDelinquencyPolicyAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(createDelinquencyPolicy)).toHaveBeenCalledWith(SESSION, {
      blockAfterDays: '5',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Política de inadimplência versionada com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('propaga validação de dias com fieldErrors', async () => {
    vi.mocked(createDelinquencyPolicy).mockRejectedValueOnce(
      new ValidationError('Dados inválidos para política de inadimplência.', {
        blockAfterDays: ['Informe um número inteiro de dias.'],
      }),
    );
    const formData = buildForm({
      blockAfterDays: 'abc',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });

    const result = await createDelinquencyPolicyAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.fieldErrors).toEqual({ blockAfterDays: ['Informe um número inteiro de dias.'] });
    expect(result.values).toEqual({
      blockAfterDays: 'abc',
      toleranceDays: '2',
      validFrom: '2026-12-01',
    });
  });
});

describe('endProductLinkAction', () => {
  it('encerra o vínculo com a data informada', async () => {
    const formData = buildForm({
      linkId: '33333333-3333-4333-8333-333333333333',
      validTo: '2026-12-01',
    });

    const result = await endProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(endProductLink)).toHaveBeenCalledWith(SESSION, {
      linkId: '33333333-3333-4333-8333-333333333333',
      validTo: '2026-12-01',
    });
    expect(result).toEqual({ ok: true, message: 'Vínculo com a empresa (SPE) encerrado com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('omite a data final quando o campo está ausente', async () => {
    const formData = buildForm({ linkId: '33333333-3333-4333-8333-333333333333' });

    await endProductLinkAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(endProductLink)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({ validTo: undefined }),
    );
  });
});

describe('updateParticipationAction', () => {
  it('passa apenas os campos preenchidos', async () => {
    const formData = buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
      role: 'Fornecedor Revisado',
    });

    const result = await updateParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateParticipation)).toHaveBeenCalledWith(SESSION, {
      participationId: '44444444-4444-4444-8444-444444444444',
      shareAmount: undefined,
      sharePercent: undefined,
      role: 'Fornecedor Revisado',
    });
    expect(result).toEqual({ ok: true, message: 'Regra de participação atualizada com sucesso.' });
    expect(revalidatePath).toHaveBeenCalledWith('/painel', 'layout');
  });

  it('repasse em R$ vazio vira undefined', async () => {
    const formData = buildForm({
      participationId: '44444444-4444-4444-8444-444444444444',
      shareAmount: '',
      sharePercent: '10',
    });

    await updateParticipationAction({ ok: false, message: '' }, formData);

    expect(vi.mocked(updateParticipation)).toHaveBeenCalledWith(
      SESSION,
      expect.objectContaining({ shareAmount: undefined, sharePercent: '10' }),
    );
  });
});
