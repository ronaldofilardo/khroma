import { isIP } from 'node:net';

interface TrustedClientIp {
  readonly ip: string | undefined;
  readonly source: string;
}

const TRUSTED_SINGLE_HEADERS = [
  'cf-connecting-ip',
  'x-vercel-forwarded-for',
  'x-real-ip',
] as const;

function isPrivateIpv4(address: string): boolean {
  if (address.startsWith('10.') || address.startsWith('127.') || address.startsWith('192.168.')) {
    return true;
  }
  if (!address.startsWith('172.')) return false;
  const secondOctet = Number(address.split('.')[1]);
  return secondOctet >= 16 && secondOctet <= 31;
}

function isPrivateOrLocalIp(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized === '::1' || normalized.startsWith('fc') || normalized.startsWith('fd')) {
    return true;
  }
  if (normalized.startsWith('::ffff:')) {
    return isPrivateIpv4(normalized.slice(7));
  }
  return isPrivateIpv4(normalized);
}

function sanitizeIpCandidate(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().slice(0, 45);
  return isIP(trimmed) !== 0 ? trimmed : undefined;
}

/**
 * Extrai o IP do cliente priorizando cabeçalhos assinados pelo proxy de borda.
 * Em `x-forwarded-for`, lê da direita para a esquerda o último hop não-privado.
 */
export function extractTrustedClientIp(requestHeaders: Headers): TrustedClientIp {
  for (const headerName of TRUSTED_SINGLE_HEADERS) {
    const firstToken = requestHeaders.get(headerName)?.split(',')[0] ?? null;
    const candidate = sanitizeIpCandidate(firstToken);
    if (candidate !== undefined) return { ip: candidate, source: headerName };
  }

  const forwarded = requestHeaders.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded.split(',').map((token) => sanitizeIpCandidate(token)).filter(Boolean) as string[];
    const edgeHop = [...hops].reverse().find((hop) => !isPrivateOrLocalIp(hop)) ?? hops[hops.length - 1];
    if (edgeHop !== undefined) return { ip: edgeHop, source: 'x-forwarded-for-edge' };
  }

  return { ip: undefined, source: 'none' };
}
