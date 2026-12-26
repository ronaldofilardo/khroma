# Módulo `notifications` (Peanut)

Emissão, leitura paginada e sincronização de notificações de prazo por perfil (`SUPORTE`, `GESTOR`, `INTEGRADOR`, `FUNCIONARIO`).

## Entrypoints principais (`src/modules/notifications/server/`)

- **Emissão e leitura:** `notification-emitter.ts`, `notification-read-service.ts`, `notification-page-read-service.ts`, `notification-repository.ts`
- **Sincronização de prazos:** `notification-deadline-sync-service.ts`, `deadline-sync-suporte.ts`, `deadline-sync-gestor.ts`, `deadline-sync-integrator.ts`, `deadline-sync-funcionario.ts`

## Invariantes e cuidados

- Leituras e contadores são sempre filtrados pelo ator/organização via RLS — nunca retorne notificações de outro tenant.
- Notificações de prazo são sincronizadas por perfil específico (cada `deadline-sync-*.ts` tem um único papel).

## Efeitos colaterais

- É consumido via hooks por outros módulos (`hierarchy`, `locations`, `billing`, etc.). Mantenha a emissão desacoplada de lógica pesada de UI.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/FLUXO_USUARIO.md`](../../../docs/FLUXO_USUARIO.md)
