# Arquitetura & Diagramas UML — KHROMA CRM

Complemento visual do `TRD.md` e `FLUXO_USUARIO.md` com diagramas de sequência (`sequenceDiagram`) e entidades (`erDiagram`). Última revisão: **2026-12-26** (commit base `6c58b74`).

## 1. Sequência — Autenticação e Sessão (`AUTH` scope)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant A as Server Action (/entrar)
  participant RL as RateLimit (PostgreSQL)
  participant DB as PostgreSQL (RLS AUTH)

  U->>A: email + senha
  A->>RL: consumePersistent(login:ip)
  RL-->>A: allowed / retryAfterSeconds
  alt limite excedido
    A-->>U: RATE_LIMITED (429)
  else permitido
    A->>DB: executeAuthTransaction (users SELECT, login_attempts/sessions ALL)
    DB-->>A: GRANTED / LOCKED / DENIED
    A-->>U: Cookie HttpOnly + Secure + SameSite=Strict → redirect /painel
  end
```

## 2. Sequência — Transação Multi-Tenant (`RBAC + RLS`)

```mermaid
sequenceDiagram
  autonumber
  participant C as Client / UI
  participant L as PainelLayout / Action
  participant S as Server Service
  participant TX as executeTenantTransaction
  participant DB as PostgreSQL (FORCE RLS)

  C->>L: Request / Action
  L->>L: getCachedSession()
  L->>S: Chama serviço com Session
  S->>TX: executeTenantTransaction(session, permission, callback)
  TX->>TX: assertAuthorized(session, permission)
  TX->>DB: set_config(organization_id, actor_id, scope, true)
  TX->>DB: assertAcceptancesUpToDate()
  TX->>DB: Executa query (filtrada por RLS)
  DB-->>S: Somente linhas autorizadas
  S-->>C: DTO sanitizado
```

## 3. Sequência — Reporte de Erro (Zero Imagem / LGPD)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant B as ReportErrorButton
  participant A as submitErrorReportAction
  participant RL as RateLimit (PostgreSQL)
  participant DB as outbox_events

  U->>B: Descreve erro (sem screenshot)
  B->>A: { description, route, viewport }
  A->>A: getCachedSession()
  A->>RL: consumePersistent(error-report:user)
  A->>A: sanitizeReportRoute + redactFields()
  A->>DB: INSERT outbox_events (USER_ERROR_REPORT -> SUPPORT_QUEUE)
  A-->>B: { success: true, correlationId }
```

## 4. Diagrama Entidade-Relacionamento (Macro)

```mermaid
erDiagram
  ORGANIZATION ||--o{ USER : "possui"
  ORGANIZATION ||--o{ ORGANIZATION : "manager_id (carteira)"
  ORGANIZATION ||--o{ CONSUMER_ACCOUNT : "atende"
  CONSUMER_ACCOUNT ||--o{ CONTRACT_ITEM : "habilita"
  CONSUMER_ACCOUNT ||--o{ CHARGE : "recebe"
  CHARGE ||--o{ CHARGE_ITEM : "detalha"
  PRODUCT ||--o{ CONTRACT_ITEM : "licencia"
  PRODUCT ||--o{ EQUIPMENT_INVENTORY : "identifica S/N"
  OUTBOX_EVENT }o--|| SYSTEM_QUEUE : "enfileira"
```

## 5. Fluxograma — Ciclo de Negócio Ponta a Ponta

```mermaid
flowchart LR
  S["SUPORTE (Operadora)"] -->|"licencia"| G["Gestor / Master"]
  G -->|"licencia carteira"| I["Integrador"]
  I -->|"habilita serviços e Direito de Uso"| C["Organização Consumidora"]
  C -->|"vencimento"| B["Cobrança Asaas (+ R$ 2,00)"]
  B -->|"webhook de pagamento"| W["Confirmação / Baixa"]
  W -->|"reativa item"| C
  W -->|"licenças quitadas"| D["Apuração e Distribuição"]
  D -->|"lotes e repasses"| G
```

## 6. Fluxograma — Mapa de Dependências entre Módulos

```mermaid
flowchart TD
  APP["src/app (páginas, Server Actions, /api)"] --> KERNEL["src/server (RBAC, RLS, audit, rate-limit)"]
  APP --> HIER["hierarchy (5 níveis e carteira)"]
  APP --> CAT["catalog (produtos, preços, fornecedores)"]
  APP --> CONT["contracts (contas, itens, kits, RMA)"]
  APP --> EQ["equipment (S/N, rastreio, saúde F40)"]
  APP --> BILL["billing (cobrança, Asaas, acesso)"]
  APP --> DIST["distribution (apuração e lotes)"]
  CONT <-->|"estoque e ativação"| EQ
  CONT -->|"fato gerador"| BILL
  CAT -->|"regras e participação"| DIST
  BILL -->|"licenças quitadas"| DIST
  KERNEL --> COMP["compliance (aceites HMAC e LGPD)"]
  HIER --> NOTIF["notifications (prazos e alertas)"]
  LOC["locations (unidades e check-in)"] --> NOTIF
```
