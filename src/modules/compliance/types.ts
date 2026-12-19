import { z } from 'zod';

const legalDocumentTypeSchema = z.enum([
  'TERMOS_DE_USO',
  'POLITICA_PRIVACIDADE',
  'TERMOS_ANEXO_GESTOR',
  'TERMOS_ANEXO_COORDENADOR',
  'TERMOS_ANEXO_INTEGRADOR',
  'TERMOS_ANEXO_FUNCIONARIO',
  'POLITICA_INTERNA_SUPORTE',
  'CONTRATO_FORNECEDOR',
  'CONTRATO_GESTOR',
  'CONTRATO_INTEGRADOR',
  'CONTRATO_GESTOR_INTEGRADOR',
  'CONTRATO_CONSUMIDOR',
  'CONTRATO_CONSUMIDOR_EMPRESARIAL',
  'ANEXO_OPERADOR_DADOS',
  'TERMO_DIREITO_USO',
  'AUTORIZACAO_RESPONSAVEL',
]);

export const createLegalDocumentVersionInputSchema = z.object({
  type: legalDocumentTypeSchema,
  title: z.string().trim().min(3).max(160),
  version: z.string().trim().min(1).max(20),
  content: z.string().trim().min(10, 'Conteúdo do documento deve ter ao menos 10 caracteres.'),
  status: z
    .enum(['RASCUNHO', 'PENDENTE_VALIDACAO_JURIDICA', 'VIGENTE'])
    .default('PENDENTE_VALIDACAO_JURIDICA'),
});

const guardianRelationSchema = z.enum(['PAI', 'MAE', 'TUTOR_LEGAL']);

export const createGuardianLinkInputSchema = z.object({
  minorFullName: z.string().trim().min(2).max(160),
  minorDocument: z.string().trim().min(9).max(20).optional(),
  guardianFullName: z.string().trim().min(2).max(160),
  guardianDocument: z.string().trim().min(9).max(20).optional(),
  relation: guardianRelationSchema,
  verified: z.boolean().default(false),
});
