import { z } from 'zod';
import { assetStatusSchema } from '@/modules/contracts/contract-enum-schemas';
import { contractTermMonthsSchema } from '@/modules/catalog/product-commercial-schema';

/** Entradas dos ativos vinculados à conta do consumidor (Sprints C e D). */

export const createContractItemInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  productId: z.string().uuid('ID de produto inválido.'),
  description: z
    .string()
    .trim()
    .min(2, 'Descrição do ativo deve ter ao menos 2 caracteres.')
    .max(200, 'Descrição do ativo deve ter no máximo 200 caracteres.'),
  serialNumber: z.string().trim().max(100).optional(),
  serviceIds: z.array(z.string().uuid()).optional(),
  parentItemId: z.string().uuid('ID de ativo pai inválido.').optional(),
  contractTermMonths: contractTermMonthsSchema,
});

export const setAssetStatusInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
  status: assetStatusSchema,
});

export const updateContractItemInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
  description: z
    .string()
    .trim()
    .min(2, 'Descrição do ativo deve ter ao menos 2 caracteres.')
    .max(200, 'Descrição do ativo deve ter no máximo 200 caracteres.'),
  serialNumber: z.string().trim().max(100).optional(),
});

export const deleteContractItemInputSchema = z.object({
  itemId: z.string().uuid('ID de ativo inválido.'),
});

export const enableAllAccountAssetsInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
});

export const addAccountServicesInputSchema = z.object({
  consumerAccountId: z.string().uuid('ID de conta inválido.'),
  parentItemId: z.string().uuid('ID de ativo pai inválido.').optional(),
  parentItemIds: z.array(z.string().uuid('ID de ativo pai inválido.')).optional(),
  serviceIds: z
    .array(z.string().uuid('ID de serviço inválido.'))
    .min(1, 'Selecione ao menos um serviço Khroma.'),
  contractTermMonths: contractTermMonthsSchema,
});
