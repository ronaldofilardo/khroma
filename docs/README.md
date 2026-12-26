# Documentação do KHROMA CRM

Índice canônico da pasta `docs/`. **Fonte única de verdade** para versão do schema e commit base — última revisão: **2026-12-26** (commit base `6c58b74`, **68 models**, **50 enums**, **87 migrations**).

## 1. Documentos Canônicos Vivos

| Documento | Papel |
|---|---|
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

## 4. Peanuts & Verificação de Deriva (`docs-drift`)

- [`src/modules/billing/README.md`](../src/modules/billing/README.md) — Contrato rápido (Peanut) do módulo financeiro/cobrança.
- [`src/modules/equipment/README.md`](../src/modules/equipment/README.md) — Contrato rápido (Peanut) do módulo de hardware/rastreio/F40.
- Verificação automática somente-leitura: `node scripts/docs-drift.mjs` (valida contagens do schema, links relativos e marcadores desatualizados).
