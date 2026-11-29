import { z } from 'zod';
import { ACCOUNT_KINDS, ASSET_STATUSES } from '@/modules/contracts/domain/contracts-rules';

/** Enums de formulário das entradas do painel do Integrador (Sprint C). */
export const consumerAccountKindSchema = z.enum(ACCOUNT_KINDS);

export const assetStatusSchema = z.enum(ASSET_STATUSES);
