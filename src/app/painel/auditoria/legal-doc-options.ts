import type { LegalDocumentType } from '@/modules/compliance/domain/acceptance-policy-rules';

export interface LegalDocumentTypeOption {
  readonly value: LegalDocumentType;
  readonly label: string;
}

export const LEGAL_DOCUMENT_TYPE_OPTIONS: readonly LegalDocumentTypeOption[] = [
  { value: 'TERMOS_DE_USO', label: 'Termos Gerais da Plataforma' },
  { value: 'POLITICA_PRIVACIDADE', label: 'Política de Privacidade (LGPD)' },
  { value: 'TERMOS_ANEXO_GESTOR', label: 'Termos — Anexo A (Gestor)' },
  { value: 'TERMOS_ANEXO_COORDENADOR', label: 'Termos — Anexo B (Coordenador)' },
  { value: 'TERMOS_ANEXO_INTEGRADOR', label: 'Termos — Anexo C (Integrador)' },
  { value: 'TERMOS_ANEXO_FUNCIONARIO', label: 'Termos — Anexo D (Funcionário)' },
  { value: 'POLITICA_INTERNA_SUPORTE', label: 'Política Interna do SUPORTE' },
  { value: 'CONTRATO_FORNECEDOR', label: 'Contrato (a) — KHROMA e Fornecedor' },
  { value: 'CONTRATO_GESTOR', label: 'Contrato (b) — KHROMA e Gestor' },
  { value: 'CONTRATO_INTEGRADOR', label: 'Contrato (c) — KHROMA e Integrador' },
  { value: 'CONTRATO_GESTOR_INTEGRADOR', label: 'Contrato (d) — Aditivo Gestor/Integrador' },
  { value: 'CONTRATO_CONSUMIDOR', label: 'Contrato (e) — Consumidor (CDC)' },
  { value: 'CONTRATO_CONSUMIDOR_EMPRESARIAL', label: 'Contrato (e) — Empresarial (B2B)' },
  { value: 'ANEXO_OPERADOR_DADOS', label: 'Anexo Comum de Operador de Dados (DPA)' },
  { value: 'TERMO_DIREITO_USO', label: 'Termo de Pessoa com Direito de Uso' },
  { value: 'AUTORIZACAO_RESPONSAVEL', label: 'Autorização de Responsável Legal (Menor)' },
] as const;
