import { describe, expect, it } from 'vitest';
import { createPasswordHash, matchesPassword } from './password';

describe('password', () => {
  it('gera hash argon2id válido e valida senha correta e incorreta', async () => {
    const digest = await createPasswordHash('SenhaForte#2026');
    expect(digest.startsWith('$argon2id$')).toBe(true);
    expect(await matchesPassword('SenhaForte#2026', digest)).toBe(true);
    expect(await matchesPassword('OutraSenha', digest)).toBe(false);
  });

  it('retorna false quando o hash armazenado é inválido', async () => {
    expect(await matchesPassword('qualquer', 'hash-invalido')).toBe(false);
  });
});
