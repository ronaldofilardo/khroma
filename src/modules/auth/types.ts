import { z } from 'zod';
import { passwordSchema } from '@/lib/password-policy';

/**
 * Contratos de entrada do módulo de autenticação (R-07).
 * `.strict()` rejeita campo extra: identidade nunca vem do cliente (R-39).
 * Senha usa o schema único de cadastro e login (F3, I5).
 */

export const loginInputSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.').max(254),
    password: passwordSchema,
  })
  .strict();

export type AuthenticatedSessionDto = {
  readonly userId: string;
  readonly email: string;
  readonly role: string;
  readonly organizationId: string;
};
