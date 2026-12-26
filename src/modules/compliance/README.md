# Módulo `compliance` (Peanut)

Governança legal/LGPD: versões de documentos legais, aceites eletrônicos assinados (HMAC), trilha de auditoria e vínculo de responsável.

## Entrypoints principais (`src/modules/compliance/server/`)

- **Aceites eletrônicos:** `acceptance-service.ts`, `acceptance-proof-builder.ts`, `acceptance-proof-secret.ts`, `acceptance-queries.ts`, `acceptance-audit-service.ts`, `acceptance-report-service.ts`
- **Versões legais:** `legal-version-service.ts`, `legal-version-read-service.ts`, `commercial-snapshot-builder.ts`
- **Responsável legal / guardian:** `guardian-link-service.ts`, `guardian-link-read-service.ts`

## Invariantes e cuidados

- `ACCEPTANCE_PROOF_SECRET` é *fail-closed* fora de ambiente `test` (mínimo 16 caracteres).
- `executeTenantTransaction` (`src/server/tenant-transaction.ts`) chama `assertAcceptancesUpToDate()` em transações de negócio — não remova essa guarda.
- Os textos jurídicos em `docs/juridico/` são minutas (R-38) e **não** podem ser alterados sem revisão jurídica explícita.

## Efeitos colaterais

- Publicar nova versão legal obrigatória bloqueia ações de usuários que ainda não aceitaram até o novo aceite ser registrado.
- Registra provas imutáveis e snapshots comerciais para auditoria LGPD.

## Referências

- [`docs/CHECKLIST_SEGURANCA.md`](../../../docs/CHECKLIST_SEGURANCA.md) · [`docs/juridico/README.md`](../../../docs/juridico/README.md) · [`docs/ste-dev.md`](../../../docs/ste-dev.md) §8 (item 12)
