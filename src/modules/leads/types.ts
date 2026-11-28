import { z } from 'zod';

export const ingestLeadInputSchema = z.object({
  name: z.string().trim().min(2, 'Nome deve ter no mínimo 2 caracteres.').max(160),
  email: z.string().trim().email('E-mail em formato inválido.').max(254),
  phone: z.string().trim().min(8, 'Telefone deve ter no mínimo 8 dígitos.').max(20),
  origin: z.string().trim().min(1, 'Origem é obrigatória.').max(80).default('landing-page'),
  message: z.string().trim().max(1000).optional(),
});


const dddResponsibleTypeSchema = z.enum(['GESTOR', 'DISTRIBUIDOR', 'INTEGRADOR']);

export const upsertDddRouteInputSchema = z.object({
  ddd: z.string().trim().length(2, 'DDD deve conter exatamente 2 dígitos.'),
  regionName: z.string().trim().min(2, 'Nome da região deve ter no mínimo 2 caracteres.').max(100),
  responsibleType: dddResponsibleTypeSchema,
  responsibleOrgId: z.string().uuid('ID da organização responsável inválido.'),
  active: z.boolean().default(true),
});


export const assignLeadInputSchema = z.object({
  leadId: z.string().uuid('ID do lead inválido.'),
  assignedOrgId: z.string().uuid('ID da organização de destino inválido.'),
  reason: z.string().trim().max(200).optional(),
});


export const delegateLeadInputSchema = z.object({
  leadId: z.string().uuid('ID do lead inválido.'),
  integratorOrgId: z.string().uuid('ID do integrador de destino inválido.'),
  notes: z.string().trim().max(300).optional(),
});


export const updateLeadStatusInputSchema = z.object({
  leadId: z.string().uuid('ID do lead inválido.'),
  status: z.enum(['CONVERTED', 'DISCARDED']),
  details: z.string().trim().max(300).optional(),
});

