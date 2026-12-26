# Módulo `onboarding` (Peanut)

Resolução de progresso e estado do primeiro acesso / cadastros iniciais de usuários no painel.

## Entrypoints principais

- `onboarding-service.ts` — Orquestração e atualização de etapas de onboarding
- `onboarding-read-service.ts` — Leitura do estado atual
- `onboarding-progress-resolver.ts` — Cálculo das etapas concluídas/pendentes
- `onboarding-rules.ts` (`domain/`) — Regras puras de elegibilidade e conclusão

## Invariantes e cuidados

- Toda leitura e mutação usa `executeTenantTransaction` com escopo da organização do ator.
- O progresso deve ser idempotente: recarregar a página não pode duplicar etapas concluídas.

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/FLUXO_USUARIO.md`](../../../docs/FLUXO_USUARIO.md)
