# Módulo `leads` (Peanut)

Ingestão externa, roteamento por DDD, atribuição, delegação e leitura da caixa de entrada de leads.

## Entrypoints principais

- `lead-ingestion-service.ts` — Ingestão via endpoint autenticado (`LEAD_INGESTION_SECRET`, *fail-closed*)
- `ddd-route-service.ts` — Roteamento geográfico por DDD
- `lead-assignment-service.ts` / `lead-delegation-service.ts` — Atribuição e delegação na carteira
- `lead-read-service.ts` — Consultas da caixa de entrada
- `lead-notification-hooks.ts` — Disparo de alertas para `notifications`
- `lead-phone-rules.ts` / `lead-routing-rules.ts` (`domain/`) — Normalização de telefone e regras puras de roteamento

## Invariantes e cuidados

- A ingestão (`/api/leads/ingest`) exige `x-khroma-lead-secret` válido (*fail-closed*).
- Conversão de lead em conta consumidora ocorre no módulo `contracts` (`src/modules/contracts/server/consumer-account-lead-convert.ts`).

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/FLUXO_USUARIO.md`](../../../docs/FLUXO_USUARIO.md)
