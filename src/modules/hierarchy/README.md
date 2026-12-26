# Módulo `hierarchy` (Peanut)

Estrutura de 5 níveis (`SUPORTE`, `GESTOR`, `COORDINATOR` / Coordenador, `INTEGRADOR`, `EMPLOYEE` / Funcionário), carteiras, delegação, custódia e visão geral de suporte/gestor.

## Entrypoints principais (`src/modules/hierarchy/server/`)

- **Criação e status de atores:** `manager-create-service.ts`, `manager-update-service.ts`, `coordinator-create-service.ts`, `integrator-create-service.ts`, `integrator-update-service.ts`, `employee-create-service.ts`, `actor-status-service.ts`, `team-member-status-service.ts`
- **Carteira e custódia:** `integrator-assignment-service.ts`, `integrator-custody-service.ts`, `integrator-custody-guard.ts`, `portfolio-transfer-service.ts`, `portfolio-transfer-departure.ts`
- **DDD / roteamento e parceiros:** `manager-ddd-route-service.ts`, `manager-update-ddd-sync.ts`, `partner-organization-service.ts`
- **Asaas próprio do integrador (guard):** `integrator-asaas-disable-guard.ts`
- **Leituras de painel:** `hierarchy-tree-read-service.ts`, `hierarchy-tree-repository.ts`, `hierarchy-summary-read-service.ts`, `gestor-portfolio-read.ts`, `gestor-integrator-overview-read.ts`, `support-overview-read.ts`, `painel-bootstrap-service.ts`

## Invariantes e cuidados

- Nunca compare `role === '...'` diretamente para autorizar: use permissões atômicas via `executeTenantTransaction`.
- Desativar Asaas do integrador passa obrigatoriamente por `integrator-asaas-disable-guard.ts`.
- Transferências de carteira e custódia preservam histórico auditável e notificam envolvidos via `hierarchy-notification-hooks.ts`.

## Efeitos colaterais

- Dispara notificações via módulo `notifications` e atualiza visibilidade RLS de carteira (`manager_id`).
- Grava `AuditLog` em alterações de status, transferência e custódia.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ste-dev.md`](../../../docs/ste-dev.md) §3.2 · [`docs/FLUXO_USUARIO.md`](../../../docs/FLUXO_USUARIO.md)
