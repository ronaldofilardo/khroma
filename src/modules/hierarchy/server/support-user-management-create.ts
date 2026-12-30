import { z } from 'zod';
import { cpfSchema } from '@/lib/cpf';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { createPasswordHash } from '@/server/password';
import type { Session } from '@/server/session';
import { USER_ROLES } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { persistSupportManagedUser } from './support-user-management-persist';

const createSupportUserSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  document: cpfSchema,
  role: z.enum(USER_ROLES),
  organizationId: z.string().uuid(),
  password: z.string().min(12, 'A senha inicial deve ter ao menos 12 caracteres.').max(128),
});

export async function createSupportManagedUser(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'user:manage');
  if (session.role !== 'SUPORTE') {
    throw new ForbiddenError('Cadastro global de usuários exclusivo do SUPORTE.');
  }

  const parsed = createSupportUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cadastrar usuário.', parsed.error.flatten().fieldErrors);
  }

  try {
    const documentHash = hashDocument(parsed.data.document);
    const documentEncrypted = encryptField(parsed.data.document);
    const passwordHash = await createPasswordHash(parsed.data.password);
    return await executeTenantTransaction(session, 'user:manage', (tx) =>
      persistSupportManagedUser(tx, session, {
        ...parsed.data,
        email: parsed.data.email.toLowerCase(),
        documentHash,
        documentEncrypted,
        passwordHash,
      }),
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError('E-mail ou CPF já cadastrado.');
    }
    throw error;
  }
}
