import { encryptField, hashDocument } from '@/lib/encrypt';
import type { createConsumerAccountInputSchema } from '@/modules/contracts/consumer-account-schemas';
import type { updateConsumerAccountInputSchema } from '@/modules/contracts/consumer-account-update-schema';

const toOpt = (val?: string) => val || null;

type ConsumerProfileInput = Pick<
  ReturnType<typeof createConsumerAccountInputSchema.parse>,
  | 'name'
  | 'kind'
  | 'document'
  | 'cep'
  | 'addressNumber'
  | 'phone'
  | 'email'
  | 'responsibleName'
  | 'responsibleCpf'
  | 'responsibleEmail'
  | 'responsiblePhone'
  | 'responsibleRole'
>;

function buildConsumerProfileData(input: ConsumerProfileInput) {
  const docDigits = (input.document ?? '').replace(/\D/g, '');
  const personType = docDigits.length === 14 ? 'PJ' : docDigits.length === 11 ? 'PF' : null;
  const isPj = personType === 'PJ';
  const rawDocument = toOpt(input.document);
  const rawResponsibleCpf = isPj ? toOpt(input.responsibleCpf) : null;

  return {
    name: input.name,
    kind: input.kind,
    personType,
    // LGPD (Fase 4b expand-and-contract): deixa de gravar PII em texto claro;
    // leitores priorizam *_encrypted com fallback para registros legados.
    document: null,
    documentEncrypted: rawDocument ? encryptField(rawDocument) : null,
    documentHash: rawDocument ? hashDocument(rawDocument) : null,
    cep: toOpt(input.cep),
    addressNumber: toOpt(input.addressNumber),
    phone: toOpt(input.phone),
    email: toOpt(input.email),
    responsibleName: isPj ? toOpt(input.responsibleName) : null,
    responsibleCpf: null,
    responsibleCpfEncrypted: rawResponsibleCpf ? encryptField(rawResponsibleCpf) : null,
    responsibleCpfHash: rawResponsibleCpf ? hashDocument(rawResponsibleCpf) : null,
    responsibleEmail: isPj ? toOpt(input.responsibleEmail) : null,
    responsiblePhone: isPj ? toOpt(input.responsiblePhone) : null,
    responsibleRole: isPj ? toOpt(input.responsibleRole) : null,
  };
}

/** Monta os dados persistíveis de ConsumerAccount na criação. */
export function buildConsumerAccountData(
  organizationId: string,
  input: ReturnType<typeof createConsumerAccountInputSchema.parse>,
) {
  return {
    organizationId,
    dueDay: input.dueDay,
    ...buildConsumerProfileData(input),
  };
}

/** Monta os dados cadastrais para edição (preserva dueDay e contractTermMonths). */
export function buildConsumerAccountUpdateData(
  input: ReturnType<typeof updateConsumerAccountInputSchema.parse>,
  updatedBy: string,
) {
  return {
    ...buildConsumerProfileData(input),
    updatedBy,
  };
}
