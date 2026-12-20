import { asaasRequest, type AsaasEnvironment } from './integrator-asaas-http';

export type AsaasCustomerRecord = { readonly id: string; readonly name?: string; readonly cpfCnpj?: string };

export type AsaasPaymentRecord = {
  readonly id: string;
  readonly status: string;
  readonly value: number;
  readonly netValue?: number;
  readonly invoiceUrl?: string;
  readonly bankSlipUrl?: string;
  readonly externalReference?: string;
  readonly dueDate?: string;
  readonly paymentDate?: string;
  readonly confirmedDate?: string;
  readonly deleted?: boolean;
};

export type CreateAsaasCustomerInput = {
  readonly name: string; readonly cpfCnpj: string;
  readonly email?: string | null; readonly phone?: string | null; readonly externalReference?: string;
};

export type CreateAsaasPaymentInput = {
  readonly customer: string;
  readonly billingType: 'UNDEFINED' | 'PIX' | 'BOLETO' | 'CREDIT_CARD';
  readonly value: number; readonly dueDate: string;
  readonly description: string; readonly externalReference: string;
};

type ListResponse<T> = { readonly data?: readonly T[]; readonly hasMore?: boolean; readonly totalCount?: number };

export function createCustomer(env: AsaasEnvironment, apiKey: string, input: CreateAsaasCustomerInput): Promise<AsaasCustomerRecord> {
  return asaasRequest<AsaasCustomerRecord>({
    environment: env, apiKey, method: 'POST', path: '/customers',
    body: {
      name: input.name, cpfCnpj: input.cpfCnpj,
      ...(input.email ? { email: input.email } : {}),
      ...(input.phone ? { mobilePhone: input.phone } : {}),
      ...(input.externalReference ? { externalReference: input.externalReference } : {}),
    },
  });
}

export function createPayment(env: AsaasEnvironment, apiKey: string, input: CreateAsaasPaymentInput): Promise<AsaasPaymentRecord> {
  return asaasRequest<AsaasPaymentRecord>({ environment: env, apiKey, method: 'POST', path: '/payments', body: input });
}

export function getPayment(env: AsaasEnvironment, apiKey: string, paymentId: string): Promise<AsaasPaymentRecord> {
  return asaasRequest<AsaasPaymentRecord>({ environment: env, apiKey, method: 'GET', path: `/payments/${encodeURIComponent(paymentId)}` });
}

export async function findPaymentsByReference(env: AsaasEnvironment, apiKey: string, externalReference: string): Promise<readonly AsaasPaymentRecord[]> {
  const response = await asaasRequest<ListResponse<AsaasPaymentRecord>>({
    environment: env, apiKey, method: 'GET', path: `/payments?externalReference=${encodeURIComponent(externalReference)}&limit=10`,
  });
  return Array.isArray(response.data) ? response.data : [];
}

export function listPaymentsPage(env: AsaasEnvironment, apiKey: string, params: { readonly offset: number; readonly limit?: number; readonly status?: string }): Promise<ListResponse<AsaasPaymentRecord>> {
  const search = new URLSearchParams({ limit: String(params.limit ?? 100), offset: String(params.offset), ...(params.status ? { status: params.status } : {}) });
  return asaasRequest<ListResponse<AsaasPaymentRecord>>({ environment: env, apiKey, method: 'GET', path: `/payments?${search.toString()}` });
}

export function deletePayment(env: AsaasEnvironment, apiKey: string, paymentId: string): Promise<{ readonly deleted?: boolean; readonly id?: string }> {
  return asaasRequest<{ readonly deleted?: boolean; readonly id?: string }>({ environment: env, apiKey, method: 'DELETE', path: `/payments/${encodeURIComponent(paymentId)}` });
}
