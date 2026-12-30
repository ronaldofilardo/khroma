# Kernel Transversal (`src/server/`)

Infraestrutura de segurança, transação, auditoria e borda compartilhada por **todos** os módulos. **Não coloque regras de negócio de domínio aqui.**

## Arquivos principais

- **Transações e RLS:** `tenant-transaction.ts` (`executeTenantTransaction`, `executeOperatorTransaction`, `executeAuthTransaction`) e `db-types.ts`
- **Autenticação e sessão:** `authenticate.ts`, `password.ts` (argon2id), `session.ts` (`getCachedSession`), `session-store.ts`, `session-token.ts`
- **Autorização (RBAC):** `authorize.ts` (`assertAuthorized`), `permissions.ts`, `role-permissions.ts`
- **Aceites obrigatórios:** `acceptance-guard.ts`, `request-acceptance-cache.ts`
- **Rate limiting:** `rate-limit.ts` (memória FIFO para uso local/teste) e `rate-limit-pg.ts` (PostgreSQL `rate_limit_buckets`, chave HMAC com `RATE_LIMIT_KEY_SECRET`, fail-closed nos fluxos críticos; falha retorna `503`)
- **Auditoria e erros:** `audit.ts` (`recordAudit`), `persistence-errors.ts` (ex.: `P2002 → conflito`), `errors.ts`, `respond.ts`
- **Borda HTTP:** `client-ip.ts`, `cors.ts`

## Invariantes e cuidados

- As variáveis RLS usam **sempre** `set_config(..., true)` (escopo de transação); `SET` de sessão é proibido em pooler `transaction`.
- Autorização é sempre por permissão atômica (`assertAuthorized`), nunca por comparação direta de `role`.
- Alterações neste diretório afetam o sistema inteiro — mantenha testes unitários verdes e rode `pnpm verificar`.

## Referências

- [`docs/ONBOARDING.md`](../../docs/ONBOARDING.md) §5 · [`docs/ste-dev.md`](../../docs/ste-dev.md) §3.2 · [`docs/CHECKLIST_SEGURANCA.md`](../../docs/CHECKLIST_SEGURANCA.md)
