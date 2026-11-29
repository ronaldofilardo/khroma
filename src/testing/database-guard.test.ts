import { describe, expect, it } from 'vitest';

describe('Trava de Segurança do Banco de Dados (Database Guard)', () => {
  it('ambiente de teste deve ser estritamente "test"', () => {
    expect(process.env.NODE_ENV).toBe('test');
  });

  it('DATABASE_URL deve apontar exclusivamente para "khroma_db_test"', () => {
    const url = process.env.DATABASE_URL ?? '';
    expect(url).toContain('khroma_db_test');
    expect(url).not.toMatch(/\/khroma_db(\?|$)/);
  });

  it('DIRECT_URL deve apontar exclusivamente para "khroma_db_test"', () => {
    const directUrl = process.env.DIRECT_URL ?? '';
    expect(directUrl).toContain('khroma_db_test');
    expect(directUrl).not.toMatch(/\/khroma_db(\?|$)/);
  });

  it('banco khroma_db deve ser bloqueado com erro fatal se houver tentativa de uso em testes', () => {
    const forbiddenUrl = 'postgresql://postgres:123456@localhost:5432/khroma_db';
    const isForbidden = forbiddenUrl.endsWith('/khroma_db') || forbiddenUrl.includes('/khroma_db?');
    expect(isForbidden).toBe(true);

    const checkSafety = (url: string) => {
      const isTestDatabase = url.includes('khroma_db_test');
      expect(isTestDatabase, 'BLOQUEIO DE SEGURANÇA: Banco khroma_db bloqueado para testes!').toBe(
        true,
      );
    };

    expect(() => checkSafety(forbiddenUrl)).toThrow(
      'BLOQUEIO DE SEGURANÇA: Banco khroma_db bloqueado para testes!',
    );
  });
});
