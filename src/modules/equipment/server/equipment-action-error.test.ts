import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { formatEquipmentActionError, safeParseJsonArray } from './equipment-action-error';

describe('equipment-action-error', () => {
  it('sanitiza erro P2002 do Prisma sem vazar detalhes internos', () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (serial)', {
      code: 'P2002',
      clientVersion: '6.0.0',
    });

    const msg = formatEquipmentActionError(prismaError, 'Erro genérico');
    expect(msg).not.toContain('Unique constraint');
    expect(msg).toContain('Registro duplicado');
  });

  it('retorna fallback em erros internos do Prisma e preserva mensagem de domínio', () => {
    const internal = new Error('Invalid `prisma.equipmentRequest.create()` invocation: bad field');
    const domain = new Error('Saldo pendente insuficiente.');

    expect(formatEquipmentActionError(internal, 'Falha ao salvar.')).toBe('Falha ao salvar.');
    expect(formatEquipmentActionError(domain, 'Falha ao salvar.')).toBe('Saldo pendente insuficiente.');
  });

  it('safeParseJsonArray rejeita JSON malformado ou não-array', () => {
    expect(safeParseJsonArray('["SN-1"]', 'Inválido')).toEqual(['SN-1']);
    expect(() => safeParseJsonArray('{broken', 'Payload inválido.')).toThrow('Payload inválido.');
    expect(() => safeParseJsonArray('{"a":1}', 'Deve ser lista.')).toThrow('Deve ser lista.');
  });
});
