import type { TenantTransaction } from '@/server/tenant-transaction';
import { NotFoundError, ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';

/**
 * Pré-condições da criação de ativo (Sprints C e D): carregamento do produto
 * aprovado, recusando a licença básica do CRM (gerenciada automaticamente).
 */
export async function loadContractProductForCreation(tx: TenantTransaction, productId: string) {
  const product = await tx.product.findFirst({
    where: { id: productId, deletedAt: null },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      active: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  if (product === null) throw new NotFoundError('Produto não encontrado.');
  if (product.code === CRM_APP_SERVICE_CODE) {
    throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
  }
  if (!product.active) {
    throw new ValidationError('O produto não está aprovado e ativo no catálogo.', {
      productId: ['Selecione um produto aprovado e ativo.'],
    });
  }
  return product;
}
