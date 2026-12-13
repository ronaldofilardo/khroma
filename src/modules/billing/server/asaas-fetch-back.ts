type AsaasPaymentVerification = {
  readonly confirmed: boolean;
  readonly status: string;
  readonly value?: number;
};

/**
 * Consulta ativa ao provedor (fetch-back) para confirmar status do pagamento (R-30).
 * Executa GET /v3/payments/{id} com ASAAS_API_KEY antes de efetuar mutação de estado.
 */
export async function verifyAsaasPayment(
  paymentId: string,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<AsaasPaymentVerification> {
  const isNonProd = process.env.NODE_ENV !== 'production';
  if (!apiKey || apiKey.length === 0) {
    return isNonProd
      ? { confirmed: true, status: 'RECEIVED' }
      : { confirmed: false, status: 'MISSING_API_KEY' };
  }
  if (isNonProd && paymentId.startsWith('asaas_sim_')) {
    return { confirmed: true, status: 'RECEIVED' };
  }

  const baseUrl =
    process.env.ASAAS_API_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3');

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${baseUrl}/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: {
        access_token: apiKey,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return { confirmed: false, status: `HTTP_${response.status}` };
    }

    const data = (await response.json()) as { status?: string; value?: number };
    const isPaid =
      data.status === 'RECEIVED' ||
      data.status === 'CONFIRMED' ||
      data.status === 'RECEIVED_IN_CASH';

    return {
      confirmed: isPaid,
      status: data.status ?? 'UNKNOWN',
      value: data.value,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error';
    return { confirmed: false, status: `ERROR_${message}` };
  }
}
