# Módulo `outbox` (Peanut)

Fila transacional (`outbox_events`) para registrar eventos assíncronos e encaminhamentos internos (como `USER_ERROR_REPORT → SUPPORT_QUEUE`).

## Entrypoints principais

- `outbox-service.ts` — Enfileiramento e gerenciamento de eventos na tabela `outbox_events`

## Invariantes e cuidados

- Grave eventos dentro da **mesma transação** da operação de origem sempre que possível, evitando perda silenciosa.
- Não grave senhas, tokens ou PII desnecessária no payload (minimize conforme LGPD).

## Referências

- [`docs/RUNBOOK.md`](../../../docs/RUNBOOK.md) · [`docs/ARQUITETURA_UML.md`](../../../docs/ARQUITETURA_UML.md) §3
