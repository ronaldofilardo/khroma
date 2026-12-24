import { executeSystemTransaction } from '@/server/tenant-transaction';
import { NotFoundError, ValidationError } from '@/server/errors';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import {
  createGlobalAsaasCustomer,
  decryptOptionalDocument,
  onlyDigits,
} from './asaas-global-customer-http';

function assertApiKeyOrSimulate(apiKey: string | undefined): apiKey is string {
  if (apiKey) return true;
  if (canSimulateAsaasBoleto()) return false;
  throw new ValidationError('Chave ASAAS_API_KEY não configurada para emissão real de boleto.');
}

function assertValidDocument(raw: string, label: string): string {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 && digits.length !== 14) {
    throw new ValidationError(`${label} sem CPF/CNPJ válido para cadastro no Asaas.`);
  }
  return digits;
}

export async function ensureGlobalAsaasCustomerForOrg(
  organizationId: string,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<string | null> {
  if (!assertApiKeyOrSimulate(apiKey)) return null;
  const org = await executeSystemTransaction((tx) =>
    tx.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true, asaasCustomerId: true, documentEncrypted: true, phone: true },
    }),
  );
  if (!org) throw new NotFoundError('Organização não encontrada.');
  if (org.asaasCustomerId) return org.asaasCustomerId;

  const cpfCnpj = assertValidDocument(decryptOptionalDocument(org.documentEncrypted), 'Organização');
  const customerId = await createGlobalAsaasCustomer({
    name: org.name, cpfCnpj, phone: onlyDigits(org.phone) || null,
    externalReference: `org:${org.id}`, apiKey,
  });
  await executeSystemTransaction((tx) =>
    tx.organization.update({ where: { id: org.id }, data: { asaasCustomerId: customerId } }),
  );
  return customerId;
}

export async function ensureGlobalAsaasCustomerForConsumer(
  consumerAccountId: string,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<string | null> {
  if (!assertApiKeyOrSimulate(apiKey)) return null;
  const account = await executeSystemTransaction((tx) =>
    tx.consumerAccount.findUnique({
      where: { id: consumerAccountId },
      select: { id: true, name: true, asaasCustomerId: true, document: true, documentEncrypted: true, email: true, phone: true },
    }),
  );
  if (!account) throw new NotFoundError('Conta consumidora não encontrada.');
  if (account.asaasCustomerId) return account.asaasCustomerId;

  const rawDoc =
    (account.documentEncrypted ? decryptOptionalDocument(account.documentEncrypted) : '') ||
    (account.document ?? '');
  const cpfCnpj = assertValidDocument(rawDoc, 'Conta consumidora');
  const customerId = await createGlobalAsaasCustomer({
    name: account.name, cpfCnpj, email: account.email, phone: onlyDigits(account.phone) || null,
    externalReference: `consumer:${account.id}`, apiKey,
  });
  await executeSystemTransaction((tx) =>
    tx.consumerAccount.update({ where: { id: account.id }, data: { asaasCustomerId: customerId } }),
  );
  return customerId;
}
