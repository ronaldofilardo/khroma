# Módulo `error-reports` (Peanut)

Coleta de reportes de erro enviados pelo usuário a partir da UI (`ReportErrorButton`), estritamente **sem imagem** (minimização LGPD).

## Entrypoints principais

- `error-report-action.ts` — Server Action que valida, sanitiza rota/campos, aplica rate limit persistente e enfileira em `outbox_events`
- `error-report-rules.ts` (`domain/`) — Regras de validação e sanitização de payload/rota

## Invariantes e cuidados

- Zero upload de screenshot/imagem; nunca aceite anexos neste fluxo.
- Passa por `src/server/rate-limit-pg.ts` por usuário autenticado e gera `correlationId` para rastreio.

## Referências

- [`docs/ARQUITETURA_UML.md`](../../../docs/ARQUITETURA_UML.md) §3 · [`src/modules/outbox/README.md`](../outbox/README.md)
