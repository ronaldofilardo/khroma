import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { COMPANY_ID, VALID_CNPJ, companyRecord, buildSession, uniqueConstraintError } from './catalog-test-data';
import { createCompany } from './company-create-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createCompany (Empresas Fornecedoras)', () => {
  it('cria empresa com documento criptografado e hash de duplicidade', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);

    const result = await createCompany(buildSession(), {
      name: 'Empresa Responsável SA',
      document: VALID_CNPJ,
    });

    expect(result.id).toBe(COMPANY_ID);
    expect(harness.tx.responsibleCompany.create).toHaveBeenCalledWith({
      data: {
        name: 'Empresa Responsável SA',
        documentEncrypted: expect.any(String),
        documentHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_COMPANY', entityType: 'ResponsibleCompany' }),
    });
  });

  it('recusa CNPJ já cadastrado', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue({ id: COMPANY_ID });

    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'CNPJ já cadastrado para outra empresa responsável.',
    });
  });

  it('traduz constraint única do banco em conflito', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockRejectedValue(uniqueConstraintError());

    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'CNPJ já cadastrado para outra empresa responsável.',
    });
  });

  it('valida CNPJ com dígitos verificadores', async () => {
    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: '11.222.333/0001-82' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para empresa responsável.',
      details: { document: ['CNPJ inválido: dígitos verificadores não conferem.'] },
    });
  });
});
