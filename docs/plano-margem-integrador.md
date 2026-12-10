# Plano: Gestão de Margem do Integrador (Elephant/Goldfish)

**Versão:** 1.0 | **Data:** 2026-12-10 | **Fase:** F3/F4 (Ativos & Licenciamento)
**Metodologia:** STE-DEV (Elephant → Goldfish → Gate)

---

## 1. Contexto e Problema

### Situação Atual
- O Integrador vê na tela o **custo da licença** que deve pagar à Khroma (`LicensePrice` vigente por produto)
- **Não existe** mecanismo para o Integrador definir sua margem sobre esse custo
- O Integrador precisa calcular mentalmente: "quanto cobrar do cliente final?"

### Necessidade
Mecanismo visual e persistente para o Integrador gerenciar sua margem **no momento do cadastro de produtos/serviços para um cliente**, mostrando claramente:

| Componente | Fonte | Exemplo |
|------------|-------|---------|
| **Custo Khroma (Licença)** | `LicensePrice` vigente | R$ 150,00 |
| **Comodato (Hardware)** | `Product.equipmentPrice` / parcelas | R$ 80,00 |
| **Mensalidade Serviços** | Soma dos serviços vinculados | R$ 120,00 |
| **Margem do Integrador** | % configurável livre | **+ 35%** |
| **Valor Final Cliente** | Cálculo automático | **R$ 472,50** |

### Regra de Ouro
> **Khroma NÃO tem gerência sobre a margem do Integrador.** O % é livre, configurado a cada integração (por cliente/produto). Suporte e Gestor **não têm acesso** a esses dados.

---

## 2. Modelo de Dados (Elephant — Arquitetura)

### 2.1 Nova Tabela: `integrator_margin_configs`

```prisma
model IntegratorMarginConfig {
  id                    String   @id @default(uuid()) @db.Uuid
  organizationId        String   @map("organization_id") @db.Uuid      // Integrador dono
  consumerAccountId     String   @map("consumer_account_id") @db.Uuid  // Cliente final
  productId             String   @map("product_id") @db.Uuid           // Produto principal (hardware ou serviço)
  
  // Valores base (snapshot no momento da configuração)
  khromaLicensePrice    Decimal  @map("khroma_license_price") @db.Decimal(12, 2)   // LicensePrice vigente
  comodatoAmount        Decimal  @default(0) @map("comodato_amount") @db.Decimal(12, 2)
  monthlyServicesAmount Decimal  @default(0) @map("monthly_services_amount") @db.Decimal(12, 2)
  
  // Margem do Integrador (livre, Khroma não controla)
  marginPercent         Decimal  @map("margin_percent") @db.Decimal(5, 2)          // Ex: 35.00 = 35%
  marginAmount          Decimal  @map("margin_amount") @db.Decimal(12, 2)          // Calculado: base * % / 100
  
  // Valor final cobrado do cliente
  finalClientAmount     Decimal  @map("final_client_amount") @db.Decimal(12, 2)    // Base + marginAmount
  
  // 2ª Parcela (pro-rata): correção entre ativação e virada do mês
  secondInstallmentAmount Decimal? @map("second_installment_amount") @db.Decimal(12, 2)
  secondInstallmentDetails Json?  @map("second_installment_details")               // { days, dailyRate, calculation }
  
  // Metadados
  status                MarginConfigStatus @default(RASCUNHO) @map("status")
  notes                 String?  @map("notes") @db.VarChar(500)
  createdAt             DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt             DateTime @updatedAt @map("updated_at") @db.Timestamptz(3)
  createdBy             String?  @map("created_by") @db.Uuid
  updatedBy             String?  @map("updated_by") @db.Uuid
  deletedAt             DateTime? @map("deleted_at") @db.Timestamptz(3)

  organization          Organization    @relation(fields: [organizationId], references: [id], onDelete: Restrict)
  consumerAccount       ConsumerAccount @relation(fields: [consumerAccountId], references: [id], onDelete: Restrict)
  product               Product         @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@unique([organizationId, consumerAccountId, productId, status]) // Um ativo por cliente/produto
  @@index([organizationId, consumerAccountId])
  @@index([consumerAccountId])
  @@index([status])
  @@map("integrator_margin_configs")
}

enum MarginConfigStatus {
  RASCUNHO   // Editável
  ATIVO      // Em uso na cobrança
  ARQUIVADO  // Histórico
  
  @@map("margin_config_status")
}
```

### 2.2 Tabela de Itens de Serviço Vinculados (para breakdown detalhado)

```prisma
model IntegratorMarginServiceItem {
  id                       String   @id @default(uuid()) @db.Uuid
  marginConfigId           String   @map("margin_config_id") @db.Uuid
  productId                String   @map("product_id") @db.Uuid           // Serviço vinculado
  productName              String   @map("product_name") @db.VarChar(160) // Snapshot
  licensePrice             Decimal  @map("license_price") @db.Decimal(12, 2)
  quantity                 Int      @default(1) @map("quantity")
  totalAmount              Decimal  @map("total_amount") @db.Decimal(12, 2)
  createdAt                DateTime @default(now()) @map("created_at") @db.Timestamptz(3)

  marginConfig             IntegratorMarginConfig @relation(fields: [marginConfigId], references: [id], onDelete: Cascade)
  product                  Product                @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@index([marginConfigId])
  @@map("integrator_margin_service_items")
}
```

### 2.3 Convenções Obrigatórias (STE-DEV §13)

| Convenção | Implementação |
|-----------|---------------|
| **PK** | `id UUID @default(uuid()) @db.Uuid` |
| **Tenant** | `organizationId` (Integrador) — **denormalizado para RLS** |
| **RLS** | `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` + policies caminho 3 (Carteira Integrador) |
| **Soft Delete** | `deletedAt` + índice |
| **Dinheiro** | `Decimal @db.Decimal(12, 2)` — **Nunca float** |
| **Datas** | `DateTime @db.Timestamptz(3)` — UTC |
| **Auditoria** | `createdBy`, `updatedBy`, `createdAt`, `updatedAt` |
| **Classificação Dado** | `marginPercent`, `finalClientAmount` → sensível (receita do integrador), retenção 5 anos fiscal |

---

## 3. Políticas RLS (Caminho 3 — Carteira Integrador)

```sql
-- Apenas o Integrador dono vê suas configs de margem
CREATE POLICY integrator_margin_configs_integrator_select ON integrator_margin_configs
  FOR SELECT USING (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

CREATE POLICY integrator_margin_configs_integrator_insert ON integrator_margin_configs
  FOR INSERT WITH CHECK (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

CREATE POLICY integrator_margin_configs_integrator_update ON integrator_margin_configs
  FOR UPDATE USING (
    organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND current_setting('app.current_scope', true) = 'INTEGRADOR'
  );

-- SUPORTE tem acesso global (caminho 4) — apenas leitura para auditoria
CREATE POLICY integrator_margin_configs_suporte_select ON integrator_margin_configs
  FOR SELECT USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- GESTOR e CONSUMIDOR: NENHUM ACESSO (não há policy = negação silenciosa)
-- SYSTEM: NENHUM ACESSO (não é escopo de negócio)
```

> **Critical:** Não há policy para `GESTOR` nem `CONSUMIDOR` → negação automática via `FORCE RLS`.

---

## 4. Lógica de Cálculo (Goldfish — Regras de Domínio)

### 4.1 Cálculo Base (Mensalidade Recorrente)

```
baseMonthly = khromaLicensePrice + comodatoAmount + monthlyServicesAmount
marginAmount = baseMonthly * (marginPercent / 100)
finalClientAmount = baseMonthly + marginAmount
```

### 4.2 Cálculo da 2ª Parcela (Pro-rata) — Regra D-33

> **Lembrete:** A 1ª parcela paga é a **ativação da licença** (valor cheio). A 2ª parcela trata da **correção entre os dias relativos da ativação até a data de virada do mês (dueDay)**.

```
activationDate = data do pagamento da 1ª parcela (paymentConfirmedAt)
dueDay         = consumerAccount.dueDay (1-31, escolha do integrador)
monthTurnover  = próxima data de vencimento após activationDate

daysDiff = monthTurnover.day - activationDate.day  // dias entre ativação e virada
dailyRate = baseMonthly / daysInMonth(activationDate.month)
secondInstallmentAmount = dailyRate * daysDiff
```

**Exemplo:**
- Ativação: 15/01 | dueDay: 10 | Virada: 10/02
- daysDiff = 26 dias (15/01 a 10/02)
- baseMonthly = R$ 350,00 | dailyRate = 350/31 = R$ 11,29
- 2ª parcela = 11,29 * 26 = **R$ 293,54**

### 4.3 Snapshot de Preços

No momento da criação da `IntegratorMarginConfig`:
- `khromaLicensePrice` = `LicensePrice` vigente do produto (snapshot)
- `comodatoAmount` = `Product.equipmentPrice` / `comodatoMonths` (se hardware com comodato)
- `monthlyServicesAmount` = soma dos `LicensePrice` vigentes dos serviços vinculados

> **Regra:** Se `LicensePrice` mudar depois, a config existente **não** atualiza automaticamente. O Integrador deve criar nova config (versionamento implícito via status `RASCUNHO` → `ATIVO`).

---

## 5. Serviços (Goldfish — Camada de Aplicação)

### 5.1 Estrutura de Arquivos (STE-DEV §3.1)

```
src/modules/billing/server/
├── integrator-margin-service.ts        (~300 linhas) — CRUD + cálculos
├── integrator-margin-read-service.ts   (~150 linhas) — leitura para painel
├── integrator-margin-rules.ts          (~100 linhas) — regras puras (testáveis)
├── integrator-margin-rules.test.ts     — testes de domínio
└── integrator-margin-service.test.ts   — testes de integração
```

### 5.2 Permissões (RBAC Atômico)

| Ação | Permissão | Quem |
|------|-----------|------|
| Criar config de margem | `margin:create` | Integrador |
| Ler config de margem | `margin:read` | Integrador (próprias), SUPORTE (todas) |
| Atualizar config (rascunho) | `margin:update` | Integrador |
| Ativar config (rascunho → ativo) | `margin:activate` | Integrador |
| Arquivar config | `margin:archive` | Integrador |

> **Nota:** `margin:*` são permissões novas, exclusivas do Integrador.

### 5.3 Assinaturas Principais

```typescript
// Regras puras (domínio) — src/modules/billing/domain/integrator-margin-rules.ts
export function calculateMarginBreakdown(input: {
  khromaLicensePrice: Decimal;
  comodatoAmount: Decimal;
  monthlyServicesAmount: Decimal;
  marginPercent: Decimal;
}): {
  baseMonthly: Decimal;
  marginAmount: Decimal;
  finalClientAmount: Decimal;
}

export function calculateSecondInstallment(input: {
  baseMonthly: Decimal;
  activationDate: Date;
  dueDay: number;
}): {
  secondInstallmentAmount: Decimal;
  daysDiff: number;
  dailyRate: Decimal;
  monthTurnover: Date;
};

// Serviço — src/modules/billing/server/integrator-margin-service.ts
export async function createMarginConfig(session: Session, input: {
  consumerAccountId: string;
  productId: string;              // Hardware principal ou serviço standalone
  marginPercent: Decimal;         // Livre: 0 a 999.99%
  serviceProductIds?: string[];   // Serviços vinculados (opcional)
  notes?: string;
}): Promise<IntegratorMarginConfig>

export async function updateMarginConfig(session: Session, configId: string, input: {
  marginPercent?: Decimal;
  serviceProductIds?: string[];
  notes?: string;
}): Promise<IntegratorMarginConfig>  // Só permite se status = RASCUNHO

export async function activateMarginConfig(session: Session, configId: string): Promise<IntegratorMarginConfig>

export async function archiveMarginConfig(session: Session, configId: string): Promise<IntegratorMarginConfig>

// Leitura — src/modules/billing/server/integrator-margin-read-service.ts
export async function listMarginConfigs(session: Session, consumerAccountId?: string): Promise<IntegratorMarginConfigWithDetails[]>

export async function getMarginConfigDetail(session: Session, configId: string): Promise<IntegratorMarginConfigWithBreakdown>
```

---

## 6. Interface Visual (Elephant — UX)

### 6.1 Tela: "Margem do Integrador" (Nova aba no painel do cliente)

```
┌─────────────────────────────────────────────────────────────────────┐
│  Cliente: Condomínio Sol Nascente        Produto: Totem TOT01       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─ BREAKDOWN VISUAL ──────────────────────────────────────────┐  │
│  │                                                              │  │
│  │  💰 CUSTO KHROMA (Licença)           R$ 150,00  ◀──────────┐ │  │
│  │  📦 COMODATO (Hardware 24x)            R$  80,00            │ │  │
│  │  🔧 SERVIÇOS MENSAIS                   R$ 120,00            │ │  │
│  │  ─────────────────────────────────────────────────────────   │ │  │
│  │  📊 BASE MENSAL                        R$ 350,00            │ │  │
│  │                                                              │ │  │
│  │  📈 MARGEM INTEGRADOR [35,00%]  ──────►  R$ 122,50  ◀─────┐ │ │  │
│  │        ┌─────────────────────────────────────────────┐    │ │  │
│  │        │  [======████████████████░░░░░░░░░░░░░░] 35%  │    │ │  │
│  │        └─────────────────────────────────────────────┘    │ │  │
│  │  ─────────────────────────────────────────────────────────   │ │  │
│  │  ✅ VALOR FINAL CLIENTE              R$ 472,50  ◀────────┘ │  │
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─ 2ª PARCELA (PRO-RATA) ────────────────────────────────────┐  │
│  │  Ativação: 15/01/2026  |  Vencimento (dueDay): 10          │  │
│  │  Dias de correção: 26  |  Valor diário: R$ 11,29           │  │
│  │  💰 Valor 2ª parcela: R$ 293,54                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  [ Salvar como Rascunho ]  [ Ativar e Usar na Cobrança ]           │
└─────────────────────────────────────────────────────────────────────┘
```

### 6.2 Componentes Reutilizáveis

| Componente | Responsabilidade |
|------------|------------------|
| `MarginBreakdownCard` | Card visual com breakdown (custo Khroma, comodato, serviços, base, margem %, final) |
| `MarginPercentSlider` | Slider 0-500% com input numérico sincronizado, atualização em tempo real |
| `SecondInstallmentCalculator` | Card explicativo com cálculo pro-rata |
| `MarginConfigTable` | Lista de configs do cliente (rascunho/ativo/arquivado) |
| `ServiceSelector` | Multi-select de serviços vinculados ao hardware principal |

### 6.3 Estados da Configuração

| Status | Ícone | Ações Disponíveis | Visibilidade |
|--------|-------|-------------------|--------------|
| `RASCUNHO` | ✏️ | Editar, Ativar, Excluir | Integrador |
| `ATIVO` | ✅ | Arquivar, Ver histórico | Integrador (uso em cobrança) |
| `ARQUIVADO` | 📦 | Ver detalhes | Integrador (histórico) |

---

## 7. Integração com Cobrança Existente

### 7.1 Uso na Geração de `Charge` (Faturamento)

Quando o Integrador ativa uma config (`status = ATIVO`):
- O `finalClientAmount` passa a ser usado como referência na geração da cobrança mensal
- O `ChargeItem` do tipo `SERVICO` usa `amount = finalClientAmount` (em vez de `LicensePrice`)
- A taxa R$ 2,00 (canal ASAAS) continua sendo **adicionada por cima** (não entra na base da margem)

### 7.2 1ª Cobrança (Ativação) — Valor Cheio

- Usa `finalClientAmount` integral (sem pro-rata)
- Gera `Charge` com `split = UNICO` ou `SERVICO` conforme configuração

### 7.3 2ª Cobrança (Correção Pro-rata) — Valor Calculado

- Usa `secondInstallmentAmount` calculado
- Gera `Charge` separada ou `ChargeItem` adicional tipo `SERVICO`
- Identificação visual: "2ª parcela - correção pro-rata (15/01 a 10/02)"

### 7.4 3ª+ Cobranças — Recorrente

- Usa `finalClientAmount` (base mensal + margem)
- Ciclo normal mensal no `dueDay` escolhido

---

## 8. Auditoria e Conformidade (STE-DEV §3.4, §4)

### 8.1 AuditLog em Todas as Escritas

```typescript
// Exemplo no service
await recordAudit(actorId, 'CREATE_MARGIN_CONFIG', 'IntegratorMarginConfig', config.id, null, {
  consumerAccountId,
  productId,
  marginPercent,
  finalClientAmount,
  status: 'RASCUNHO'
}, correlationId);
```

### 8.2 LGPD — Classificação de Dados

| Campo | Sensível? | Finalidade | Retenção |
|-------|-----------|------------|----------|
| `marginPercent` | ✅ Sim | Formação de preço do integrador | 5 anos (fiscal) |
| `finalClientAmount` | ✅ Sim | Valor cobrado do consumidor | 5 anos (fiscal) |
| `secondInstallmentAmount` | ✅ Sim | Correção pro-rata | 5 anos (fiscal) |
| `notes` | ⚠️ Pode conter PII | Observações livres | 5 anos |

> Criptografia: **Não** (não é documento/CNPJ/CPF). Hash determinístico: **Não** (não é campo de busca). Máscara em logs: **Sim** (`marginPercent` → `***%`, `finalClientAmount` → `R$ ***,**`).

---

## 9. Testes (Goldfish — Validação)

### 9.1 Testes de Domínio (Puros) — `integrator-margin-rules.test.ts`

```typescript
describe('calculateMarginBreakdown', () => {
  it('calcula margem 35% sobre base R$ 350', () => {
    const result = calculateMarginBreakdown({
      khromaLicensePrice: 150,
      comodatoAmount: 80,
      monthlyServicesAmount: 120,
      marginPercent: 35
    });
    expect(result.baseMonthly).toBe(350);
    expect(result.marginAmount).toBe(122.50);
    expect(result.finalClientAmount).toBe(472.50);
  });

  it('margem 0% = valor final = base', () => { ... });
  it('margem 100% = valor final = 2x base', () => { ... });
  it('margem 500% permitida (livre)', () => { ... });
});

describe('calculateSecondInstallment', () => {
  it('ativação 15/01, dueDay 10 = 26 dias correção', () => { ... });
  it('ativação no dueDay = 0 dias = valor 0', () => { ... });
  it('ativação dia 31, mês 30 dias = trata corretamente', () => { ... });
});
```

### 9.2 Testes de Integração — `integrator-margin-service.test.ts`

- CRUD completo com RLS (tenant isolation)
- Permissões: Integridor próprio ✅, Outro Integrador ❌, Gestor ❌, Suporte ✅ (read)
- Transição de status: RASCUNHO → ATIVO → ARQUIVADO
- Snapshot de preços não muda após alteração de `LicensePrice`
- Auditoria gravada em todas as operações

---

## 10. Checklist de Implementação (DoD — STE-DEV §13)

> **Decisões Dev Solo (2026-12-10):**
> 1. `SUPORTE` não possui nenhum acesso (nem leitura, nem escrita, nem UI) aos dados de margem. A funcionalidade é exclusiva do perfil `INTEGRADOR`.
> 2. A configuração de margem `%` e o vínculo/evolução de equipamentos/serviços acontecem no workspace unificado **"Equipamentos & Serviços da Conta"** em `/painel/consumidores/[accountId]` (lista desduplicada + `AccountAssetComposer` inline sempre expandido abaixo + `appendToEquipmentKit` para evoluir kits existentes sem recriar outro kit), removendo `/painel/margin` e `LinkAssetModal`. A Licença básica CRM permanece sempre no preço base, e uma checkbox controla a inclusão de equipamentos/produtos na margem.

| Item | Status | Observação |
|------|--------|------------|
| **Migração Prisma** | ✅ | `integrator_margin_configs`, `integrator_margin_service_items`, índices parciais (`20261210180000` aplicada) |
| **RLS Policies** | ✅ | Exclusivo Caminho 3 (Integrador, incluindo `DELETE` em `service_items`); `SUPORTE` removido |
| **Permissões RBAC** | ✅ | `margin:create/read/update/activate/archive` apenas para `INTEGRADOR` (guardado também contra `FUNCIONARIO`) |
| **Domain Rules** | ✅ | `integrator-margin-rules.ts` + `second-installment-rules.ts` + `decimal-rules.ts` puros (sem Prisma) + testes lineares |
| **Service Layer** | ✅ | `integrator-margin-upsert-service.ts` nas 5 Server Actions (`create/append` Kit, Catálogo, Serviços, Não Khroma) + `getIntegratorAccountDetail` + `appendToEquipmentKit` |
| **UI Components** | ✅ | `AccountFinancialOverview`, `AssetPriceSummary`, `AccountAssetComposer` (aba Kit incremental), `MarginSummaryBlock`, lista desduplicada |
| **Página Painel** | ✅ | Workspace completo unificado em `/painel/consumidores/[accountId]` (`/painel/margin` e `LinkAssetModal` removidos) |
| **Integração Billing** | ✅ | `applyMarginPriceOverride` em `loadFaturableAccount` |
| **Auditoria** | ✅ | `recordAudit` em todas escritas |
| **LGPD/Glossário** | ✅ | Campos sensíveis classificados em `docs/glossario.md` |
| **Verificação** | ✅ | `typecheck`, `lint`, `test`, `deps:check` (0 erros margem) e `deadcode` (0 órfãos margem) |

---

## 11. Riscos e Mitigações

| Risco | Impacto | Prob. | Mitigação |
|-------|---------|-------|-----------|
| Vazamento de margem para Gestor/Suporte | Crítico (comercial) | Baixa | RLS estrito: apenas caminho 3 (Integrador) tem WRITE; Suporte só READ auditoria |
| Cálculo pro-rata errado | Alto (financeiro) | Média | Testes exaustivos de borda (meses 28/29/30/31 dias, dueDay 31) |
| LicensePrice muda e config fica desatualizada | Médio | Alta | Snapshot no momento da criação; documentar que Integrador deve recriar |
| Integrador perde configs ao excluir conta | Médio | Baixa | Soft delete + status ARQUIVADO; não cascade delete |
| Performance em lista com muitos itens | Baixo | Média | Índices compostos + paginação no read service |

---

## 12. Próximos Passos (Gate — Aprovação)

1. **Revisão Técnica** — Tech Lead valida schema, RLS, regras de cálculo
2. **Revisão de Produto** — PO valida UX, breakdown visual, terminologia
3. **Aprovação** — Gate STE-DEV: "Ready to implement?"
4. **Implementação** — Fatia vertical: Migration → Domain Rules → Services → API → UI → Testes → Verificação

---

## 13. Referências

- `docs/ESQUEMA_BANCO.md` — Matriz de acesso, convenções
- `docs/PRD.md` — Regras D-33 (3 ciclos), D-16 (fechamento), D-22/23 (Integrador não é ator distribuição)
- `docs/ste-dev.md` — Arquitetura, RLS, permissões, DoD
- `prisma/schema.prisma` — Modelos atuais (`LicensePrice`, `Product`, `ConsumerAccount`, `Charge`)
- `src/modules/billing/domain/*-rules.ts` — Padrão de regras puras testáveis

---

## 14. Adendo de Evolução — UI Inline & Trava Comercial na 1ª Inserção

- **Workspace inline em `/painel/consumidores/[accountId]`:** `/painel/margin`, `/api/margin/*` e `LinkAssetModal` foram removidos; a margem `%` e o preview em tempo real passaram a residir no composer inline `AccountAssetComposer` + `AccountFinancialOverview`.
- **Trava na 1ª inserção (`dueDayLockedAt` + `integrator_account_margin_defaults`):** ao inserir o primeiro kit, equipamento ou serviço na conta, o sistema trava o dia de vencimento (`dueDay`) e a regra de margem (`marginPercent` + `includeProductsInMargin`), replicando-os automaticamente em todas as inserções subsequentes.
- **Checkbox nas 4 abas & Destravamento automático:** na 1ª inserção (conta destravada), todas as 4 abas exibem a opção `"Incluir equipamentos/produtos na margem (exceto Licença básica CRM)"`; após o travamento, é exibido banner somente leitura (`LockedMarginBanner`). Se todos os itens não-CRM forem removidos antes de existir qualquer cobrança não cancelada, a conta destrava automaticamente.

---

**Fim do Plano — Elephant (Arquitetura) + Goldfish (Regras) → Gate (Aprovação)**