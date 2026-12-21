const FALLBACK_HREF = '/painel/notificacoes';
const MAX_HREF_LENGTH = 240;

/** Aceita apenas caminhos internos relativos sob `/painel` (anti-open-redirect). */
export function sanitizeNotificationHref(rawHref: string): string {
  const trimmed = rawHref.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_HREF_LENGTH) return FALLBACK_HREF;
  if (!trimmed.startsWith('/painel')) return FALLBACK_HREF;
  if (trimmed.startsWith('//') || trimmed.includes('\\') || trimmed.includes('://')) return FALLBACK_HREF;
  const charAfter = trimmed.charAt(7);
  if (charAfter !== '' && charAfter !== '/' && charAfter !== '?' && charAfter !== '#') return FALLBACK_HREF;
  return trimmed;
}
