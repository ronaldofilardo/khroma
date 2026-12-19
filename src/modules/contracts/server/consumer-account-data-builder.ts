import { encryptField, hashDocument } from '@/lib/encrypt';
import type { createConsumerAccountInputSchema } from '@/modules/contracts/consumer-account-schemas';

const toOpt = (val?: string) => val || null;

/** Monta os dados persistíveis de ConsumerAccount cifrando CPF/CNPJ e CPF do responsável. */
export function buildConsumerAccountData(
  organizationId: string,
  input: ReturnType<typeof createConsumerAccountInputSchema.parse>,
) {
  const docDigits = (input.document ?? '').replace(/\D/g, '');
  const personType = docDigits.length === 14 ? 'PJ' : docDigits.length === 11 ? 'PF' : null;
  const isPj = personType === 'PJ';
  const rawDocument = toOpt(input.document);
  const rawResponsibleCpf = isPj ? toOpt(input.responsibleCpf) : null;

  return {
    organizationId,
    name: input.name,
    kind: input.kind,
    dueDay: input.dueDay,
    personType,
    document: rawDocument,
    documentEncrypted: rawDocument ? encryptField(rawDocument) : null,
    documentHash: rawDocument ? hashDocument(rawDocument) : null,
    cep: toOpt(input.cep),
    addressNumber: toOpt(input.addressNumber),
    phone: toOpt(input.phone),
    email: toOpt(input.email),
    responsibleName: isPj ? toOpt(input.responsibleName) : null,
    responsibleCpf: rawResponsibleCpf,
    responsibleCpfEncrypted: rawResponsibleCpf ? encryptField(rawResponsibleCpf) : null,
    responsibleCpfHash: rawResponsibleCpf ? hashDocument(rawResponsibleCpf) : null,
    responsibleEmail: isPj ? toOpt(input.responsibleEmail) : null,
    responsiblePhone: isPj ? toOpt(input.responsiblePhone) : null,
    responsibleRole: isPj ? toOpt(input.responsibleRole) : null,
  };
}
