import { decryptField } from '@/lib/encrypt';
import { formatCep } from '@/lib/cep';
import { formatCpfCnpj } from '@/app/painel/consumidores/components/consumer-document-format';

export type ConsumerAccountEditDto = {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly document: string;
  readonly cep: string;
  readonly addressNumber: string;
  readonly phone: string;
  readonly email: string;
  readonly responsibleName: string;
  readonly responsibleCpf: string;
  readonly responsibleEmail: string;
  readonly responsiblePhone: string;
  readonly responsibleRole: string;
};

type RawEditableAccount = {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly document?: string | null;
  readonly documentEncrypted?: string | null;
  readonly cep?: string | null;
  readonly addressNumber?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly responsibleName?: string | null;
  readonly responsibleCpf?: string | null;
  readonly responsibleCpfEncrypted?: string | null;
  readonly responsibleEmail?: string | null;
  readonly responsiblePhone?: string | null;
  readonly responsibleRole?: string | null;
};

function safeDecrypt(stored: string | null | undefined, fallback: string | null | undefined): string {
  if (stored) {
    try {
      return decryptField(stored);
    } catch {
      return fallback ?? '';
    }
  }
  return fallback ?? '';
}

export function toConsumerEditDto(raw: RawEditableAccount): ConsumerAccountEditDto {
  const plainDoc = safeDecrypt(raw.documentEncrypted, raw.document);
  const plainRespCpf = safeDecrypt(raw.responsibleCpfEncrypted, raw.responsibleCpf);
  return {
    id: raw.id,
    name: raw.name,
    kind: raw.kind,
    document: plainDoc ? formatCpfCnpj(plainDoc) : '',
    cep: raw.cep ? formatCep(raw.cep) : '',
    addressNumber: raw.addressNumber ?? '',
    phone: raw.phone ?? '',
    email: raw.email ?? '',
    responsibleName: raw.responsibleName ?? '',
    responsibleCpf: plainRespCpf ? formatCpfCnpj(plainRespCpf) : '',
    responsibleEmail: raw.responsibleEmail ?? '',
    responsiblePhone: raw.responsiblePhone ?? '',
    responsibleRole: raw.responsibleRole ?? '',
  };
}
