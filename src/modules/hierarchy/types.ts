import { z } from 'zod';
import { cnpjSchema } from '@/lib/cnpj';
import { passwordSchema } from '@/lib/password-policy';
import { settlementDaySchema } from './settlement-day-schema';

export const paymentFlowSchema = z.enum(['DIRETO', 'VIA_INTEGRADOR']);
export type PaymentFlow = z.infer<typeof paymentFlowSchema>;

const commissionPercentSchema = z
  .union([z.number(), z.string()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null || val === '') return 0;
    const str = String(val).trim().replace(',', '.');
    const num = Number(str);
    return Number.isFinite(num) && num >= 0 && num <= 100 ? num : 0;
  });

// CNPJ obrigatório para Gestor e Integrador (Q-14), com dígitos verificadores
// (C-02): schema canônico em lib/cnpj.ts, compartilhado com o catálogo.

export const createManagerInputSchema = z.object({
  name: z.string().trim().min(2, 'Nome da organização deve ter ao menos 2 caracteres.').max(160),
  document: cnpjSchema,
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  password: passwordSchema,
  isDistributor: z.boolean().default(false),
  commissionPercent: commissionPercentSchema,
  regionName: z.string().trim().min(2, 'Nome da região deve ter ao menos 2 caracteres.').max(100).optional(),
  assignedDdds: z.string().trim().optional(),
  cep: z.string().trim().max(12).optional(),
  street: z.string().trim().max(255).optional(),
  addressNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(40).optional(),
  registrationStatus: z.string().trim().max(80).optional(),
  registrationStatusDate: z.string().trim().max(30).optional(),
});

export const createCoordinatorInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  password: passwordSchema,
  managerOrganizationId: z.string().uuid('ID de organização inválido.').optional(),
});

export const createIntegratorInputSchema = z.object({
  name: z.string().trim().min(2, 'Nome da organização deve ter ao menos 2 caracteres.').max(160),
  document: cnpjSchema,
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  password: passwordSchema,
  managerOrganizationId: z.string().uuid('ID do Gestor inválido.').optional().nullable(),
  paymentFlow: paymentFlowSchema.default('DIRETO'),
  usesAsaas: z.boolean().default(true),
  cep: z.string().trim().max(12).optional(),
  street: z.string().trim().max(255).optional(),
  addressNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(40).optional(),
  registrationStatus: z.string().trim().max(80).optional(),
  registrationStatusDate: z.string().trim().max(30).optional(),
  settlementDay: settlementDaySchema,
});

export const createEmployeeInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  password: passwordSchema,
  integratorOrganizationId: z.string().uuid('ID de organização inválido.').optional(),
});

export const transferPortfolioInputSchema = z.object({
  fromManagerOrgId: z.string().uuid('ID do Gestor de origem inválido.'),
  toManagerOrgId: z.string().uuid('ID do Gestor de destino inválido.'),
  reason: z.string().trim().min(5, 'Informe o motivo da transferência de carteira.').max(255),
});

/** Atribuição de integrador em custódia a um Gestor titular (F9). */
export const assignIntegratorInputSchema = z.object({
  integratorOrganizationId: z.string().uuid('ID do Integrador inválido.'),
  managerOrganizationId: z.string().uuid('ID do Gestor inválido.'),
  reason: z.string().trim().max(255).optional(),
});

export const updateManagerInputSchema = z.object({
  id: z.string().uuid('ID do Gestor inválido.'),
  name: z.string().trim().min(2, 'Nome da organização deve ter ao menos 2 caracteres.').max(160),
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  isDistributor: z.boolean().default(false),
  commissionPercent: commissionPercentSchema,
  regionName: z.string().trim().min(2, 'Nome da região deve ter ao menos 2 caracteres.').max(100).optional(),
  assignedDdds: z.string().trim().optional(),
  cep: z.string().trim().max(12).optional(),
  street: z.string().trim().max(255).optional(),
  addressNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(40).optional(),
  registrationStatus: z.string().trim().max(80).optional(),
  registrationStatusDate: z.string().trim().max(30).optional(),
});

export const updateIntegratorInputSchema = z.object({
  id: z.string().uuid('ID do Integrador inválido.'),
  settlementDay: settlementDaySchema,
  name: z.string().trim().min(2, 'Nome da organização deve ter ao menos 2 caracteres.').max(160),
  fullName: z.string().trim().min(2, 'Nome completo deve ter ao menos 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail inválido.').max(254),
  managerOrganizationId: z.string().uuid('ID do Gestor inválido.').optional().nullable(),
  paymentFlow: paymentFlowSchema.default('DIRETO'),
});

export const toggleActorStatusInputSchema = z.object({
  organizationId: z.string().uuid('ID da organização inválido.'),
});
