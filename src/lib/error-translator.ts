import {
  AppError,
  ValidationError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from '@/server/errors';

type PrismaErrorLike = {
  readonly code?: string;
  readonly meta?: {
    readonly target?: readonly string[] | string;
    readonly field_name?: string;
  };
  readonly message?: string;
};

function translatePrismaConstraint(error: PrismaErrorLike): string | null {
  if (error.code === 'P2002') {
    const target = String(error.meta?.target ?? '');
    if (target.includes('document_hash') || target.includes('document')) {
      return 'Este CNPJ/CPF já está cadastrado para outra organização na rede.';
    }
    if (target.includes('email')) {
      return 'Já existe um usuário cadastrado com este endereço de e-mail.';
    }
    if (target.includes('serial_number')) {
      return 'Já existe um equipamento cadastrado com este número de série.';
    }
    return 'Já existe um registro com estes dados únicos no sistema.';
  }

  if (error.code === 'P2003') {
    return 'Não foi possível concluir a ação: registro vinculado dependente não foi localizado.';
  }

  if (error.code === 'P2025') {
    return 'O registro solicitado não foi localizado no banco de dados.';
  }

  if (error.code === 'P2028') {
    return 'A operação excedeu o tempo limite no servidor. Tente novamente em instantes.';
  }

  return null;
}

function translateKnownAppError(error: unknown): string | null {
  if (error instanceof ValidationError) {
    return error.message || 'Por favor, corrija os campos destacados no formulário.';
  }
  if (error instanceof ForbiddenError) {
    return error.message || 'Você não tem permissão para realizar esta operação.';
  }
  if (error instanceof NotFoundError) {
    return error.message || 'O registro solicitado não existe ou você não tem acesso a ele.';
  }
  if (error instanceof ConflictError || error instanceof AppError) {
    return error.message;
  }
  return null;
}

function translateNetworkOrSystemError(error: unknown): string | null {
  if (!(error instanceof Error)) return null;
  const errorText = error.message.toLowerCase();
  if (errorText.includes('network') || errorText.includes('fetch') || errorText.includes('econnrefused')) {
    return 'Oscilação temporária de conexão com o servidor. Tente novamente em instantes.';
  }
  if (errorText.includes('unique constraint')) {
    return 'Já existe um registro com estes mesmos dados no sistema.';
  }
  return null;
}

export function translateErrorMessage(error: unknown): string {
  const appMessage = translateKnownAppError(error);
  if (appMessage !== null) return appMessage;

  if (typeof error === 'object' && error !== null && 'code' in error) {
    const prismaMessage = translatePrismaConstraint(error as PrismaErrorLike);
    if (prismaMessage !== null) return prismaMessage;
  }

  const systemMessage = translateNetworkOrSystemError(error);
  if (systemMessage !== null) return systemMessage;

  return 'Não foi possível concluir a operação. Tente novamente.';
}
