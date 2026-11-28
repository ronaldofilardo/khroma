import { z } from 'zod';

/**
 * Schema único de senha (F3, I5): o mesmo contrato em cadastro e login.
 * Mínimo de 8 caracteres. Sem valor pré-preenchido em formulário (F4).
 */

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `A senha deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, `A senha deve ter no máximo ${MAX_PASSWORD_LENGTH} caracteres.`);
