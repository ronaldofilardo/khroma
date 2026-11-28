import { hash, verify, type Algorithm } from '@node-rs/argon2';

/**
 * Hash de senha com argon2id e salt único (R-41, SB-03).
 * md5, sha1 e comparação em texto puro são proibidos.
 */

// Algorithm.Argon2id = 2 no @node-rs/argon2.
// Usamos o literal numérico para compatibilidade com isolatedModules: true.
const ARGON2ID_ALGORITHM = 2 as unknown as Algorithm;

const OPTIONS = {
  algorithm: ARGON2ID_ALGORITHM,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

export async function createPasswordHash(plain: string): Promise<string> {
  return hash(plain, OPTIONS);
}

export async function matchesPassword(plain: string, stored: string): Promise<boolean> {
  try {
    return await verify(stored, plain);
  } catch {
    return false;
  }
}
