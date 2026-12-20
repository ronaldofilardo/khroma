type AsaasPaymentVerification = {
  readonly confirmed: boolean;
  readonly status: string;
  readonly value?: number;
};

function canSimulateVerification(): boolean {
  if (process.env.NODE_ENV === 'test') return true;
  return process.env.NODE_ENV !== 'production' && process.env.ASAAS_ALLOW_SIMULATION === 'true';
}

/**
 * Consulta ativa ao provedor (fetch-back) para confirmar status do pagamento (R-30).
 * Executa GET /v3/payments/{id} com ASAAS_API_KEY antes de efetuar mutação de estado.
 * Nunca opera fail-open em produção ou staging sem ASAAS_ALLOW_SIMULATION=true.
 */
export async function verifyAsaasPayment(
  paymentId: string,
  apiKey: string | undefined = process.env.ASAAS_API_KEY,
): Promise<AsaasPaymentVerification> {
  const simulate = canSimulateVerification();
  if (!apiKey || apiKey.length === 0) {
    return simulate
      ? { confirmed: true, status: 'RECEIVED' }
      : { confirmed: false, status: 'MISSING_API_KEY' };
  }
  if (simulate && paymentId.startsWith('asaas_sim_')) {
    return { confirmed: true, status: 'RECEIVED' };
  }

  const baseUrl =
    process.env.ASAAS_API_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://api.asaas.com/v3'
      : 'https://sandbox.asaas.com/api/v3');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${baseUrl}/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: {
        access_token: apiKey,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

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
  } finally {
    clearTimeout(timeoutId);
  }
}
