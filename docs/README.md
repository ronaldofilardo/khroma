# Documentação do KHROMA CRM

Índice canônico da pasta `docs/`. **Fonte única de verdade** para versão do schema e commit base — última revisão: **2026-12-31** (commit base `3c4cd3f`, **69 models**, **50 enums**, **101 migrations**).

> **Novo na equipe?** Comece pelo [`README.md`](../README.md) da raiz e pelo **[`ONBOARDING.md`](./ONBOARDING.md)**.

## 0. Roteiro de Leitura (para nova equipe)

| Quando | Leia | Objetivo |
|---|---|---|
| **Primeiros 30 min** | [`README.md`](../README.md) → [`ONBOARDING.md`](./ONBOARDING.md) | Subir o ambiente local, evitar armadilhas de Prisma/RLS e entender o mapa das pastas. |
| **Dia 1** | [`ARQUITETURA_UML.md`](./ARQUITETURA_UML.md) → [`glossario.md`](./glossario.md) | Enxergar os fluxos de auth/RLS/erro e fixar o vocabulário (`Direito de Uso`, `Kit`, `Fornecedor`). |
| **Antes de codar num módulo** | `src/modules/<modulo>/README.md` (Peanut) | Conhecer fronteira, entrypoints reais, invariantes e efeitos colaterais do módulo. |
| **Semana 1** | [`ste-dev.md`](./ste-dev.md) → [`ESQUEMA_BANCO.md`](./ESQUEMA_BANCO.md) → [`FLUXO_USUARIO.md`](./FLUXO_USUARIO.md) | Dominar decisões técnicas, RLS, tabelas e jornadas por perfil. |
| **Sob demanda / PR de risco** | [`CHECKLIST_SEGURANCA.md`](./CHECKLIST_SEGURANCA.md), [`PRD.md`](./PRD.md), [`TRD.md`](./TRD.md) | Conferir requisitos, OWASP/LGPD e dívidas conhecidas. |

## 1. Documentos Canônicos Vivos

| Documento | Papel |
|---|---|
| [ONBOARDING.md](./ONBOARDING.md) | Guia prático de entrada e transição de equipe (setup, receitas do dia a dia e armadilhas). |
| [RUNBOOK.md](./RUNBOOK.md) | Guia operacional: deploy, migrations remotas, rollback, rotação de segredos e diagnóstico. |
| [ste-dev.md](./ste-dev.md) | **System of Record** (R-26): decisões técnicas, arquitetura, RLS, segurança, dívidas, rollback e registro de entregas. Referenciado por `src/server/*` e `scripts/verificar.sh`. |
| [glossario.md](./glossario.md) | Vocabulário controlado (R-01): nomes canônicos, entidades, rótulos de UI e classificação de dados. |
| [ESQUEMA_BANCO.md](./ESQUEMA_BANCO.md) | Mapa de tabelas, enums, caminhos RLS e evoluções do `prisma/schema.prisma`. |
| [CHECKLIST_SEGURANCA.md](./CHECKLIST_SEGURANCA.md) | Verificações de segurança, OWASP/LGPD, hardening e pendências abertas. |
| [PRD.md](./PRD.md) | Requisitos de produto, visão e capacidades entregues. |
| [TRD.md](./TRD.md) | Requisitos técnicos, stack, decisões travadas e dívidas conhecidas. |
| [FLUXO_USUARIO.md](./FLUXO_USUARIO.md) | Fluxos de tela por perfil e jornadas operacionais. |
| [ARQUITETURA_UML.md](./ARQUITETURA_UML.md) | Diagramas UML (`sequenceDiagram` e `erDiagram`) dos fluxos críticos. |

## 2. Documentos Jurídicos (`docs/juridico/`)

Os 11 arquivos em [`docs/juridico/`](./juridico/README.md) são minutas e contratos legais (R-38) e só devem ser alterados com revisão jurídica explícita.

- **Pendência LGPD aberta:** atualizar `CONTRATO_INTEGRADOR` e `ANEXO_OPERADOR_DADOS` para contemplar a integração técnica `INTEGRADOR_ASAAS` (conta Asaas própria do integrador e retenção de `Charge.totalAmount`/`AuditLog`), registrada em [`ste-dev.md`](./ste-dev.md) §8 e [`CHECKLIST_SEGURANCA.md`](./CHECKLIST_SEGURANCA.md).

## 3. Arquivo Histórico (`docs/archive/`)

Planos e especificações já concluídos ou substituídos, preservados apenas para rastreabilidade histórica:

- [`archive/plano-desenvolvimento.md`](./archive/plano-desenvolvimento.md) — Plano inicial F1–F7 (superado por `ste-dev.md`).
- [`archive/escopo-consolidado-khroma-crm.md`](./archive/escopo-consolidado-khroma-crm.md) — Escopo consolidado base (2026-11-19).
- [`archive/plano-refatoracao.md`](./archive/plano-refatoracao.md) — Histórico datado de refatoração.
- [`archive/plano-renomeio-combo-para-kit.md`](./archive/plano-renomeio-combo-para-kit.md) — Renomeio "Combo" → "Kit" (concluído).
- [`archive/plano-8-itens-estoque-gestor-integrador.md`](./archive/plano-8-itens-estoque-gestor-integrador.md) — Spec de estoque Gestor/Integrador (concluído).
- [`archive/plano-margem-integrador.md`](./archive/plano-margem-integrador.md) — Spec de margem do integrador (concluído).
- [`archive/plano-asaas-integrador.md`](./archive/plano-asaas-integrador.md) — Spec F39 Asaas próprio do integrador. *(Nota: preserva cabeçalho "Draft Finalizado", mas já está implementado no código e migrations; pendência LGPD transferida para `ste-dev.md` §8.)*
- [`archive/plano-gestor-saude-financeira.md`](./archive/plano-gestor-saude-financeira.md) — Spec de Saúde Financeira do Gestor. *(Nota: preserva cabeçalho "Draft Finalizado", mas já está implementado via `20261220213500_f40_gestor_charge_health_fn` e `gestor-integrator-overview-read.ts`.)*
- [`archive/changelog-entregas.md`](./archive/changelog-entregas.md) — Diário histórico de entregas `ste-dev.md` §8.12–§8.24 (extraído em 2026-12-26 para manter o Hay enxuto).
- [`archive/plano-correcao-seguranca-lgpd.md`](./archive/plano-correcao-seguranca-lgpd.md) — Plano de correção de segurança e LGPD (itens de código concluídos/absorvidos em `CHECKLIST_SEGURANCA.md`; itens externos em `ste-dev.md` §8).
- [`archive/plano-execucao-auditoria-geral.md`](./archive/plano-execucao-auditoria-geral.md) — Plano de execução da auditoria geral (Fases 1–3 e 5–8 concluídas; Fases 4 e 9 acompanhadas em `ste-dev.md` §8).

## 4. Peanuts & Verificação de Deriva (`docs-drift`)

- [`src/server/README.md`](../src/server/README.md) — Kernel transversal (RLS, RBAC, sessão, auditoria, rate limit).
- [`src/modules/auth/README.md`](../src/modules/auth/README.md) — Login, lockout 5×/15 min e sessão (`AUTH`).
- [`src/modules/billing/README.md`](../src/modules/billing/README.md) — Cobrança, Asaas, fechamento e acesso.
- [`src/modules/catalog/README.md`](../src/modules/catalog/README.md) — Produtos, empresas/fornecedores, preços e políticas.
- [`src/modules/compliance/README.md`](../src/modules/compliance/README.md) — Termos, aceites HMAC e governança LGPD.
- [`src/modules/contracts/README.md`](../src/modules/contracts/README.md) — Contas de consumidor, itens, kits e RMA.
- [`src/modules/distribution/README.md`](../src/modules/distribution/README.md) — Apuração e lotes de distribuição.
- [`src/modules/equipment/README.md`](../src/modules/equipment/README.md) — Hardware, rastreio, kits e saúde F40.
- [`src/modules/error-reports/README.md`](../src/modules/error-reports/README.md) — Reporte de erro (sem imagem, LGPD).
- [`src/modules/hierarchy/README.md`](../src/modules/hierarchy/README.md) — Hierarquia de 5 níveis, carteira e custódia.
- [`src/modules/leads/README.md`](../src/modules/leads/README.md) — Ingestão, roteamento por DDD e caixa de entrada.
- [`src/modules/locations/README.md`](../src/modules/locations/README.md) — Locais, geolocalização e check-in.
- [`src/modules/notifications/README.md`](../src/modules/notifications/README.md) — Emissão e sincronização de prazos por perfil.
- [`src/modules/onboarding/README.md`](../src/modules/onboarding/README.md) — Progresso do primeiro acesso.
- [`src/modules/outbox/README.md`](../src/modules/outbox/README.md) — Fila transacional (`outbox_events`).
- Verificação automática somente-leitura: `pnpm docs:drift` (ou `node scripts/docs-drift.mjs`) — executada automaticamente no CI.
