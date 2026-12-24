import type { UserRole } from '@/server/session';

export type LegalDocumentType =
  | 'TERMOS_DE_USO' | 'POLITICA_PRIVACIDADE' | 'TERMOS_ANEXO_GESTOR' | 'TERMOS_ANEXO_COORDENADOR'
  | 'TERMOS_ANEXO_INTEGRADOR' | 'TERMOS_ANEXO_FUNCIONARIO' | 'POLITICA_INTERNA_SUPORTE' | 'CONTRATO_FORNECEDOR'
  | 'CONTRATO_GESTOR' | 'CONTRATO_INTEGRADOR' | 'CONTRATO_GESTOR_INTEGRADOR' | 'CONTRATO_CONSUMIDOR'
  | 'CONTRATO_CONSUMIDOR_EMPRESARIAL' | 'ANEXO_OPERADOR_DADOS' | 'TERMO_DIREITO_USO' | 'AUTORIZACAO_RESPONSAVEL';

export const ALL_ACCEPTANCE_ROLES: readonly UserRole[] = [
  'SUPORTE',
  'GESTOR',
  'COORDENADOR',
  'INTEGRADOR',
  'FUNCIONARIO',
] as const;

export const ALL_REQUIRED_LEGAL_TYPES: readonly LegalDocumentType[] = [
  'TERMOS_DE_USO',
  'POLITICA_PRIVACIDADE',
  'TERMOS_ANEXO_GESTOR',
  'TERMOS_ANEXO_COORDENADOR',
  'TERMOS_ANEXO_INTEGRADOR',
  'TERMOS_ANEXO_FUNCIONARIO',
  'POLITICA_INTERNA_SUPORTE',
  'CONTRATO_GESTOR',
  'CONTRATO_INTEGRADOR',
  'CONTRATO_GESTOR_INTEGRADOR',
] as const;

const BASE_PARTNER_TYPES: readonly LegalDocumentType[] = [
  'TERMOS_DE_USO',
  'POLITICA_PRIVACIDADE',
];

/** Estoquista é dispensado de aceite individual na plataforma. */
export function requiresAcceptance(role: UserRole): boolean {
  return role !== 'ESTOQUISTA';
}

/** Tipos de documentos vigentes obrigatórios para o perfil e vínculo do usuário. */
export function getRequiredDocumentTypesForUser(
  role: UserRole,
  hasManager: boolean,
): readonly LegalDocumentType[] {
  switch (role) {
    case 'SUPORTE':
      return ['POLITICA_INTERNA_SUPORTE'];
    case 'GESTOR':
      return [...BASE_PARTNER_TYPES, 'TERMOS_ANEXO_GESTOR', 'CONTRATO_GESTOR'];
    case 'COORDENADOR':
      return [...BASE_PARTNER_TYPES, 'TERMOS_ANEXO_COORDENADOR'];
    case 'INTEGRADOR':
      return [
        ...BASE_PARTNER_TYPES,
        'TERMOS_ANEXO_INTEGRADOR',
        'CONTRATO_INTEGRADOR',
        ...(hasManager ? (['CONTRATO_GESTOR_INTEGRADOR'] as const) : []),
      ];
    case 'FUNCIONARIO':
      return [...BASE_PARTNER_TYPES, 'TERMOS_ANEXO_FUNCIONARIO'];
    case 'ESTOQUISTA':
      return [];
  }
}
