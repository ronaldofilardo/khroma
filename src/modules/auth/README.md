# Módulo `auth` (Peanut)

Autenticação de sessão, controle de tentativas (lockout 5× / 15 min) e concessão de sessão após validação de credenciais.

## Entrypoints principais

- `login-action.ts` — Server Action de login (`/entrar`)
- `login-attempt-service.ts` — Registro e consulta de tentativas de login (RLS `AUTH`)
- `login-session-grant.ts` — Criação/emissão de cookie de sessão (`HttpOnly`, `Secure`, `SameSite=Strict`)
- `lockout-rules.ts` (`domain/`) — Regras puras de bloqueio temporário
- `types.ts` — Tipos públicos de autenticação

## Invariantes e cuidados

- Operações de login rodam em escopo RLS `AUTH` (`executeAuthTransaction`), nunca com contexto amplo de negócio.
- Rate limit de login usa `src/server/rate-limit-pg.ts` (persistente no PostgreSQL) para resistir a múltiplos workers.
- Senhas usam `argon2id` (`src/server/password.ts`); nunca registre senha ou token em log.

## Referências

- [`docs/ARQUITETURA_UML.md`](../../../docs/ARQUITETURA_UML.md) §1 · [`docs/CHECKLIST_SEGURANCA.md`](../../../docs/CHECKLIST_SEGURANCA.md)
