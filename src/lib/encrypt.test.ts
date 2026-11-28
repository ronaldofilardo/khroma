import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { randomBytes } from 'node:crypto';
import { decryptField, encryptField, hashDocument, normalizeDocument } from '@/lib/encrypt';

/** Campos restritos: AES-256-GCM no repouso, hash determinístico para busca (R-38, SB-17). */

const ORIGINAL_ENCRYPTION_KEY = process.env.FIELD_ENCRYPTION_KEY;
const ORIGINAL_PEPPER = process.env.FIELD_HASH_PEPPER;

beforeEach(() => {
  process.env.FIELD_ENCRYPTION_KEY = randomBytes(32).toString('hex');
  process.env.FIELD_HASH_PEPPER = randomBytes(16).toString('hex');
});

afterEach(() => {
  process.env.FIELD_ENCRYPTION_KEY = ORIGINAL_ENCRYPTION_KEY;
  process.env.FIELD_HASH_PEPPER = ORIGINAL_PEPPER;
});

describe('encryptField / decryptField', () => {
  it('recupera o texto original', () => {
    const stored = encryptField('123.456.789-01');

    expect(decryptField(stored)).toBe('123.456.789-01');
  });

  it('gera saídas distintas para o mesmo texto (IV novo por valor)', () => {
    expect(encryptField('12345678901')).not.toBe(encryptField('12345678901'));
  });

  it('não expõe o texto em claro no valor armazenado', () => {
    expect(encryptField('12345678901')).not.toContain('12345678901');
  });

  it('rejeita valor corrompido', () => {
    expect(() => decryptField('sem-separador')).toThrow(/formato inválido/);
  });

  it('rejeita auth tag de tamanho errado antes de decifrar', () => {
    const stored = encryptField('12345678901');
    const parts = stored.split(':');

    expect(() => decryptField(`${parts[0]}:AAAA:${parts[2]}`)).toThrow(/Auth tag inválida/);
  });

  it('falha quando a chave não está configurada', () => {
    delete process.env.FIELD_ENCRYPTION_KEY;

    expect(() => encryptField('x')).toThrow(/FIELD_ENCRYPTION_KEY/);
  });
});

describe('normalizeDocument', () => {
  it('remove máscara e não dígitos', () => {
    expect(normalizeDocument('123.456.789-01')).toBe('12345678901');
  });
});

describe('hashDocument', () => {
  it('é estável entre chamadas para documentos equivalentes', () => {
    expect(hashDocument('123.456.789-01')).toBe(hashDocument('12345678901'));
  });

  it('difere entre documentos distintos', () => {
    expect(hashDocument('12345678901')).not.toBe(hashDocument('12345678902'));
  });

  it('produz SHA-256 hexadecimal', () => {
    expect(hashDocument('12345678901')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('falha quando o pepper não está configurado', () => {
    delete process.env.FIELD_HASH_PEPPER;

    expect(() => hashDocument('12345678901')).toThrow(/FIELD_HASH_PEPPER/);
  });
});
