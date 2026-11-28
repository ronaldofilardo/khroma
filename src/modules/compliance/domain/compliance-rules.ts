/**
 * Regras puras de domínio para Compliance, Termos e Menores (§6.9, D-29, D-30).
 * Sem efeitos colaterais.
 */

type LegalVersionStatusType =
  | 'RASCUNHO'
  | 'PENDENTE_VALIDACAO_JURIDICA'
  | 'VIGENTE'
  | 'SUBSTITUIDA';

/**
 * Define se uma versão de documento jurídico está apta a receber aceites de usuários.
 * Versões em RASCUNHO ou SUBSTITUÍDAS não podem receber novos aceites.
 */
export function canAcceptDocumentVersion(status: LegalVersionStatusType): boolean {
  return status === 'VIGENTE' || status === 'PENDENTE_VALIDACAO_JURIDICA';
}

/**
 * Validação de autorização de serviço para pessoa menor de idade (§6.9, Q-10).
 * Menor sem responsável legal com vínculo ativo não pode receber serviço.
 */
export function isServiceAllowedForMinor(link: {
  readonly active: boolean;
  readonly verifiedAt: Date | null;
}): boolean {
  return link.active && link.verifiedAt !== null;
}
