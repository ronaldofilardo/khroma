import { describe, expect, it } from 'vitest';
import {
  assignIntegratorInputSchema,
  createIntegratorInputSchema,
  createManagerInputSchema,
} from './types';

const validPassword = 'senha-forte-123';

const validManager = {
  name: 'Gestor Regional Sul',
  document: '11.222.333/0001-81',
  fullName: 'Carlos Silva',
  email: 'carlos@gestor.com',
  password: validPassword,
};

describe('createManagerInputSchema (C-01, C-02, Q-14, F3)', () => {
  it('aceita CNPJ com máscara e o normaliza para 14 dígitos', () => {
    const parsed = createManagerInputSchema.safeParse({ ...validManager, isDistributor: false });
    expect(parsed.success).toBe(true);
    const data = parsed.success ? parsed.data : undefined;
    expect(data?.document).toBe('11222333000181');
  });

  it('recusa CNPJ ausente: é obrigatório para Gestor', () => {
    const parsed = createManagerInputSchema.safeParse({ ...validManager, document: '' });
    expect(parsed.success).toBe(false);
    const fieldErrors = parsed.success ? undefined : parsed.error.flatten().fieldErrors;
    expect(fieldErrors?.['document']).toBeDefined();
  });

  it('recusa CNPJ com dígitos verificadores incorretos', () => {
    const parsed = createManagerInputSchema.safeParse({
      ...validManager,
      document: '11.222.333/0001-80',
    });
    expect(parsed.success).toBe(false);
    const fieldErrors = parsed.success ? undefined : parsed.error.flatten().fieldErrors;
    expect(fieldErrors?.['document']).toContain(
      'CNPJ inválido: dígitos verificadores não conferem.',
    );
  });

  it('recusa senha de 6 caracteres: schema único com mínimo 8 (F3)', () => {
    const parsed = createManagerInputSchema.safeParse({ ...validManager, password: 'abcdef' });
    expect(parsed.success).toBe(false);
    const fieldErrors = parsed.success ? undefined : parsed.error.flatten().fieldErrors;
    expect(fieldErrors?.['password']).toBeDefined();
  });

  it('aceita área de atuação e lista de DDDs de responsabilidade no cadastro', () => {
    const parsed = createManagerInputSchema.safeParse({
      ...validManager,
      regionName: 'São Paulo - Capital e Litoral',
      assignedDdds: '11, 12, 13',
    });
    expect(parsed.success).toBe(true);
    const data = parsed.success ? parsed.data : undefined;
    expect(data?.regionName).toBe('São Paulo - Capital e Litoral');
    expect(data?.assignedDdds).toBe('11, 12, 13');
  });

  it('aceita percentual de comissão da carteira com vírgula ou número', () => {
    const parsed = createManagerInputSchema.safeParse({
      ...validManager,
      commissionPercent: '25,5',
    });
    expect(parsed.success).toBe(true);
    const data = parsed.success ? parsed.data : undefined;
    expect(data?.commissionPercent).toBe(25.5);
  });
});

describe('createIntegratorInputSchema (C-01, C-02, Q-14)', () => {
  const validIntegrator = {
    name: 'Alfa Segurança Eletrônica',
    document: '00000000000191',
    fullName: 'Roberto Ramos',
    email: 'roberto@alfa.com',
    password: validPassword,
    settlementDay: 10,
  };

  it('aceita CNPJ válido sem máscara', () => {
    const parsed = createIntegratorInputSchema.safeParse(validIntegrator);
    expect(parsed.success).toBe(true);
    const data = parsed.success ? parsed.data : undefined;
    expect(data?.document).toBe('00000000000191');
    expect(data?.paymentFlow).toBe('DIRETO');
  });

  it('recusa CNPJ ausente ou inválido', () => {
    expect(
      createIntegratorInputSchema.safeParse({ ...validIntegrator, document: '' }).success,
    ).toBe(false);
    expect(
      createIntegratorInputSchema.safeParse({ ...validIntegrator, document: '12345678000100' })
        .success,
    ).toBe(false);
  });
});

describe('assignIntegratorInputSchema (F9)', () => {
  const valid = {
    integratorOrganizationId: '3f1b8a44-6f6a-4f4e-9f9f-1b2c3d4e5f60',
    managerOrganizationId: '3f1b8a44-6f6a-4f4e-9f9f-1b2c3d4e5f61',
  };

  it('aceita UUIDs válidos com motivo opcional', () => {
    expect(assignIntegratorInputSchema.safeParse(valid).success).toBe(true);
    expect(
      assignIntegratorInputSchema.safeParse({ ...valid, reason: 'Retorno da custódia' }).success,
    ).toBe(true);
  });

  it('recusa IDs que não são UUID', () => {
    expect(
      assignIntegratorInputSchema.safeParse({ ...valid, integratorOrganizationId: 'abc' }).success,
    ).toBe(false);
  });
});
