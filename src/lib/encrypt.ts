import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Criptografia em repouso de campos `restricted` (dados-seguranca.md §9).
 * AES-256-GCM. A chave vive só no servidor (FIELD_ENCRYPTION_KEY).
 * Também expõe hash determinístico para busca em campo criptografado e mascaramento de exibição.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function readEncryptionKey(): Buffer {
  const raw = process.env.FIELD_ENCRYPTION_KEY;
  if (raw === undefined || raw.length !== 64) {
    throw new Error('FIELD_ENCRYPTION_KEY ausente ou inválida: esperado 32 bytes em hexadecimal.');
  }
  return Buffer.from(raw, 'hex');
}

/** Retorna `iv:authTag:ciphertext` em base64. Cada valor recebe IV novo. */
export function encryptField(plain: string): string {
  const key = readEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':');
}

export function decryptField(stored: string): string {
  const key = readEncryptionKey();
  const [ivPart, tagPart, dataPart] = stored.split(':');
  if (ivPart === undefined || tagPart === undefined || dataPart === undefined) {
    throw new Error('Campo criptografado em formato inválido.');
  }
  const authTag = Buffer.from(tagPart, 'base64');
  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Auth tag inválida: esperado 16 bytes.');
  }
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivPart, 'base64'));
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(Buffer.from(dataPart, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

/** Normaliza documento removendo máscara e não dígitos. */
export function normalizeDocument(document: string): string {
  return document.replace(/\D/g, '');
}

/** Hash determinístico para busca em campo criptografado (SHA-256 + pepper). */
export function hashDocument(document: string): string {
  const pepper = process.env.FIELD_HASH_PEPPER;
  if (pepper === undefined || pepper.length === 0) {
    throw new Error('FIELD_HASH_PEPPER ausente: hash determinístico exige segredo fixo.');
  }
  return createHash('sha256').update(`${normalizeDocument(document)}${pepper}`).digest('hex');
}
