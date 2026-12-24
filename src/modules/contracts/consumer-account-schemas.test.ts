import { describe, expect, it } from 'vitest';
import { createConsumerAccountInputSchema } from './consumer-account-schemas';

const BASE = { name: 'Empresa X', kind: 'RESIDENCIA', dueDay: '10' };

describe('createConsumerAccountInputSchema', () => {
  it('aceita PF simples e rejeita documento/CEP inválido', () => {
    expect(createConsumerAccountInputSchema.safeParse({ ...BASE, document: '12345678901', cep: '01001-000' }).success).toBe(true);
    expect(createConsumerAccountInputSchema.safeParse({ ...BASE, document: '12345' }).success).toBe(false);
    expect(createConsumerAccountInputSchema.safeParse({ ...BASE, document: '11111111111111' }).success).toBe(false);
    expect(createConsumerAccountInputSchema.safeParse({ ...BASE, cep: '123' }).success).toBe(false);
  });

  it('exige dados do responsável para PJ sem leadId', () => {
    const pjMissing = createConsumerAccountInputSchema.safeParse({
      ...BASE, kind: 'EMPRESA', document: '11.222.333/0001-81',
    });
    expect(pjMissing.success).toBe(false);

    const pjComplete = createConsumerAccountInputSchema.safeParse({
      ...BASE, kind: 'EMPRESA', document: '11.222.333/0001-81',
      responsibleName: 'Ana Silva', responsibleCpf: '12345678901',
      responsibleEmail: 'ana@empresa.com', responsiblePhone: '11999998888', responsibleRole: 'Diretora',
    });
    expect(pjComplete.success).toBe(true);
  });

  it('dispensa campos de responsável PJ quando informado leadId', () => {
    const result = createConsumerAccountInputSchema.safeParse({
      ...BASE, kind: 'EMPRESA', document: '11.222.333/0001-81',
      leadId: '11111111-1111-4111-8111-111111111111',
    });
    expect(result.success).toBe(true);
  });
});
