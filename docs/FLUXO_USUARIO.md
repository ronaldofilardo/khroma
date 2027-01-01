# Fluxo do Usuário — KHROMA CRM
**Documento de Fluxos de Tela (User Flows)**  
Versão: 1.4 | Data: 2026-12-31 | Base: Commit `3c4cd3f` + `ste-dev.md` + `docs/archive/escopo-consolidado-khroma-crm.md`

> **Novos fluxos adicionados após 2026-12-06:**
> - **Rastreio Unificado por Série:** `/painel/distribuicao` (Suporte e Gestor Distribuidor) e `/painel/equipamentos` (Integrador), com filtros por estágio, drawer 360° e atualização sob demanda.
> - **Demanda & Compras (F40):** aba `Demanda & Compras` em `/painel/distribuicao?tab=demand` (exclusiva do `SUPORTE`), consolidando pedidos pendentes, emissão de `PurchaseOrder` e exportação CSV sigilosa ao fornecedor.
> - **Geolocalização em Duas Camadas (F38):** check-in QR/GPS de equipamentos vinculados a Local/Subdivisão/Ponto de Instalação, com gate GPS antes da ativação.
> - **Central de Notificações In-App:** `/painel/notificacoes` com pendências e avisos por perfil (exclui `ESTOQUISTA` e consumidor final), sincronização sob demanda via botão **Atualizar** e paginação por cursor.
> - **Saúde Financeira do Gestor & Asaas do Integrador (F39):** acompanhamento agregado de adimplência da carteira sem expor valores financeiros cobrados pelo integrador; botão **gerar boleto via Asaas** em `/painel/consumidores` (`933c44e`) e validação prévia antes de abrir o modal de confirmação do kit (`2c190b6`).
> - **Performance de Listas & Paginação (`f263433`, `5966f60`):** carregamento sob demanda por aba em `/painel/auditoria`, skeletons granulares (`loading.tsx`) nas 9 listas principais e paginação + busca server-side (`?pagina=`, `?busca=`) em `/painel/integradores` com contagem real de clientes por integrador.
> - **Visão Consolidada em Distribuição e Equipamentos (`6c58b74`):** nova aba padrão `consolidated` em `/painel/distribuicao` (`Suporte` e `Gestor Distribuidor`) e `/painel/equipamentos` (`Integrador`), reunindo KPIs e tabelas consolidadas de equipamentos e serviços com carregamento sob demanda por aba.
> - **Reporte de Erro In-App (`0b3697a`):** botão `ReportErrorButton` no cabeçalho (`painel-header.tsx` e `EstoquistaHeader.tsx`) e boundary `global-error.tsx`, permitindo relatar erros sem anexos visuais (Zero Imagem), com sanitização de rota e redação de campos sensíveis em `outbox_events`.
> - **Visão Executiva, Apuração & `DistributionInvoice` (`bf098ee`, `7964415`, `3c4cd3f`):** `/painel/financeiro-executivo` (abas `resumo`, `comodato`, `simulador` para `SUPORTE`), `/painel/apuracao` agrupado por período/fornecedor com envio de `DistributionInvoice`, e `/painel/extrato` (Extrato B2B & Repasse do `GESTOR` com envio de NF de repasse).
> - **Faixa Visual de Fluxo (`dedcde2`):** `FlowStepsStrip` e `PanelFlowchartModal` exibidos no topo de `/painel`, com alternância de perspectiva e link para `/academy`.
> - **Papel `PROCESSADOR` & Sinal XEQMATE (`fe98e34`, `2ae8b04`, `29e57e3`):** `/painel/processador` com toggle manual de sinal por conta, painel de itens sem PII (`ProcessorAccountItemsPanel`), bloqueio automático por inadimplência de comodato (`comodato-overdue-sync.ts`), retorno `RMA_DEFEITO` e corte fail-closed em `DESATIVADO`.
> - **Hardening B2B do `GESTOR` & Setup (`1bf3a40`, `3541f26`, `3c4cd3f`):** menu `Configurações` renomeado para `Setup` (com aba `Usuários` para `SUPORTE` e `PROCESSADOR`), aba `?aba=financeiro-b2b` em `/painel/gestores/integrador/[integratorId]`, e visão somente leitura de equipamentos/pedidos para `GESTOR` não-distribuidor em `/painel/distribuicao`.

---

## 1. Legenda Visual

| Símbolo | Significado | Cor |
|---------|-------------|-----|
| `🟦 [Tela]` | Tela/Página | Azul |
| `🟨 [Decisão]` | Decisão (losango) | Amarelo |
| `🟦 [Erro]` | Erro/Validação (caixa azul) | Azul claro |
| `🟨 [Sucesso]` | Sucesso/Confirmação (caixa amarela) | Amarelo |
| `🟥 [Bloqueio]` | Bloqueio/Acesso negado | Vermelho |
| `⬛ [Fim]` | Etapa final | Preto |

---

## 2. Fluxo Principal: Autenticação (Todos os Papéis)

```mermaid
flowchart TD
    A[🟦 Tela: /entrar - Login] --> B{🟨 Decisão: Credenciais válidas?}
    B -->|Não| C[🟦 Erro: Credenciais inválidas. Tente novamente.]
    C --> A
    B -->|Sim| D{🟨 Decisão: Usuário ATIVO?}
    D -->|Não - SUSPENDED| E[🟥 Bloqueio: Conta suspensa. Contate o SUPORTE.]
    D -->|Não - DEPARTED| F[🟥 Bloqueio: Usuário desligado.]
    D -->|Não - IN_CUSTODY| G[🟥 Bloqueio: Carteira em custódia. Acesso restrito ao SUPORTE.]
    D -->|Sim| H{🟨 Decisão: MFA habilitado e papel SUPORTE?}
    H -->|Sim| I[🟦 Tela: MFA - Código de verificação]
    I --> J{🟨 Decisão: Código MFA correto?}
    J -->|Não| K[🟦 Erro: Código inválido. Tente novamente.]
    K --> I
    J -->|Sim| L[🟨 Sucesso: Sessão criada. Redirecionando...]
    H -->|Não| L
    L --> M[🟦 Tela: /painel - Dashboard do papel]
```

### Formato Textual (conforme solicitado)

**Tela: Login** (`/entrar`)
- Campos: E-mail, Senha
- Botão: "Entrar"
- Link: "Esqueci a senha" (futuro)

**Decisão: Credenciais válidas?**
- **Se erro** → **🟦 Erro: Credenciais inválidas. Tente novamente.** → Volta para Login
- **Se sim** → Próxima decisão

**Decisão: Usuário ATIVO?**
- **Se SUSPENDED** → **🟥 Bloqueio: Conta suspensa. Contate o SUPORTE.** → Fim
- **Se DEPARTED** → **🟥 Bloqueio: Usuário desligado.** → Fim
- **Se IN_CUSTODY** → **🟥 Bloqueio: Carteira em custódia. Acesso restrito ao SUPORTE.** → Fim
- **Se ATIVO** → Próxima decisão

**Decisão: MFA habilitado e papel SUPORTE?**
- **Se sim** → **Tela: MFA - Código de verificação**
  - **Decisão: Código MFA correto?**
    - **Se erro** → **🟦 Erro: Código inválido. Tente novamente.** → Volta para MFA
    - **Se sim** → **🟨 Sucesso: Sessão criada. Redirecionando...**
- **Se não** → **🟨 Sucesso: Sessão criada. Redirecionando...**

**Tela: Dashboard** (`/painel`) — varia por papel (ver seções 3-6)

---

## 3. Fluxo: SUPORTE (Operadora KHROMA)

```mermaid
flowchart TD
    A[🟦 Tela: /painel - Dashboard SUPORTE] --> B{🟨 Decisão: Ação desejada?}
    B -->|Cadastrar Gestor| C[🟦 Tela: /painel/gestores - Novo Gestor]
    C --> D[🟦 Formulário: Razão social, CNPJ, Telefone, E-mail]
    D --> E{🟨 Decisão: CNPJ válido e único?}
    E -->|Não| F[🟦 Erro: CNPJ inválido ou já cadastrado.]
    F --> D
    E -->|Sim| G[🟦 Tela: Confirmação - Senha gerada exibida 1x]
    G --> H[🟨 Sucesso: Gestor criado. Senha: [gerada]. Anote agora.]
    H --> I[🟦 Tela: /painel/integradores - Lista atualizada]
    
    B -->|Cadastrar Integrador| J[🟦 Tela: /painel/integradores - Novo Integrador]
    J --> K[🟦 Formulário: Razão social, CNPJ, Telefone, E-mail, Canal: ASAAS/OWN]
    K --> L{🟨 Decisão: CNPJ válido e único?}
    L -->|Não| M[🟦 Erro: CNPJ inválido ou já cadastrado.]
    M --> K
    L -->|Sim| N[🟦 Tela: Confirmação - Senha gerada exibida 1x]
    N --> O[🟨 Sucesso: Integrador criado. Canal fixo: ASAAS/OWN.]
    
    B -->|Configurar Catálogo| P[🟦 Tela: /painel/configuracoes - Setup: Produtos & Serviços]
    P --> Q[🟦 Tela: /painel/configuracoes - Setup: Produtos & Serviços]
    Q --> R[🟦 Formulário: Código, Nome, Descrição, Hardware/Serviço, Comodato]
    R --> S{🟨 Decisão: Código único?}
    S -->|Não| T[🟦 Erro: Código já existe.]
    T --> R
    S -->|Sim| U[🟨 Sucesso: Produto cadastrado.]
    
    B -->|Configurar Participações| V[🟦 Tela: /painel/configuracoes - Setup: Participações]
    V --> W[🟦 Tela: Nova Participação - Produto, Ator, Papel, %, Vigência]
    W --> X{🟨 Decisão: Soma 100% por produto?}
    X -->|Não| Y[🟦 Aviso: Soma não fecha 100%. Deseja continuar?]
    Y -->|Sim| Z[🟨 Sucesso: Participação RASCUNHO.]
    Y -->|Não| W
    X -->|Sim| Z
    
    B -->|Auditoria| AA[🟦 Tela: /painel/auditoria - Filtros + Paginação]
    AA --> AB[🟨 Sucesso: Logs exibidos (before/after).]
    
    B -->|Custódia/Transferência| AC[🟦 Tela: /painel/integradores - Ação: Marcar DEPARTED]
    AC --> AD{🟨 Decisão: Confirmar custódia?}
    AD -->|Sim| AE[🟨 Sucesso: Carteira em custódia SUPORTE. AuditLog gravado.]
    AD -->|Não| AC
```

### Formato Textual Resumido

**Tela: Dashboard SUPORTE** (`/painel`)
- KPIs: Indicadores da operação (Integradores ativos, Clientes/Consumidoras reais, Licenças, Taxa arrecadada) + `FlowStepsStrip` (`PanelFlowchartModal`)
- Menu lateral (`sidebar-support-nav-sections.tsx`):
  - **Operação:** Indicadores & KPIs (`/painel`), Leads Recebidos (`/painel/leads`), Roteamento por DDD (`/painel/rotas-ddd`)
  - **Rede comercial:** Gestores (`/painel/gestores`), Integradores da Rede (`/painel/integradores`), Carteiras em Custódia (`/painel/custodia`)
  - **Financeiro:** Visão Executiva (`/painel/financeiro-executivo` — abas `resumo`, `comodato`, `simulador`), Faturamento (`/painel/faturamento`), Apuração & Distribuição (`/painel/apuracao` — fechamento por período/fornecedor e `DistributionInvoice`)
  - **Plataforma:** Setup (`/painel/configuracoes` — abas Produtos & Serviços, Empresas Fornecedoras, Inadimplência, Prazos do fechamento, Geolocalização e Usuários `SUPORTE`/`PROCESSADOR`), Gestão de Estoque (`/painel/distribuicao`), Integrações Externas (`/painel/integracoes`), Simulador de Sinal (`/painel/simulador`), Trilha de Auditoria (`/painel/auditoria`)

**Decisão: Ação desejada?**
- **Cadastrar Gestor** → **Tela: Novo Integrador (Tipo: Gestor)** → Formulário CNPJ obrigatório → **Decisão: CNPJ válido/único?** → Erro/Sucesso → Senha gerada 1x → Lista atualizada
- **Cadastrar Integrador** → **Tela: Novo Integrador (Tipo: Integrador)** → Formulário + **Canal fixo (ASAAS/OWN)** → **Decisão: CNPJ válido/único?** → Erro/Sucesso → Senha gerada 1x
- **Configurar Catálogo** → **Tela: Produtos** → Novo → **Decisão: Código único?** → Erro/Sucesso
- **Configurar Participações** → **Tela: Participações** → Nova → **Decisão: Soma 100%?** → Aviso/Sucesso (RASCUNHO → APROVADA depois)
- **Auditoria** → **Tela: Auditoria** → Filtros → Logs com before/after
- **Custódia** → **Tela: Integradores** → Marcar DEPARTED → **Decisão: Confirmar?** → Sucesso: Custódia + AuditLog

---

## 4. Fluxo: GESTOR (Master)

```mermaid
flowchart TD
    A[🟦 Tela: /painel - Dashboard Gestor] --> B{🟨 Decisão: Ação desejada?}
    B -->|Cadastrar Integrador| C[🟦 Tela: /painel/integradores - Novo Integrador]
    C --> D[🟦 Formulário: Razão social, CNPJ, Telefone, E-mail, Canal: ASAAS/OWN]
    D --> E{🟨 Decisão: CNPJ válido e único?}
    E -->|Não| F[🟦 Erro: CNPJ inválido ou já cadastrado.]
    F --> D
    E -->|Sim| G[🟦 Tela: Confirmação - Senha gerada exibida 1x]
    G --> H[🟨 Sucesso: Integrador criado na minha carteira.]
    
    B -->|Cadastrar Coordenador| I[🟦 Tela: /painel/equipe - Novo Coordenador]
    I --> J[🟦 Formulário: Nome, E-mail, CPF, Telefone]
    J --> K{🟨 Decisão: E-mail único?}
    K -->|Não| L[🟦 Erro: E-mail já cadastrado.]
    L --> J
    K -->|Sim| M[🟨 Sucesso: Coordenador criado.]
    
    B -->|Ver Carteira| N[🟦 Tela: /painel/integradores - Lista minha carteira]
    N --> O[🟦 Tela: /painel/consumidores - Consumidoras dos meus integradores]
    O --> P[🟦 Tela: /painel/extrato e /painel/saude-financeira]
    
    B -->|Leads Atribuídos| Q[🟦 Tela: /painel/meus-leads]
    Q --> R{🟨 Decisão: Lead qualificado?}
    R -->|Sim - Converter| S[🟦 Tela: Converter Lead → Org Consumidora + 1ª Cobrança]
    S --> T{🟨 Decisão: Dados válidos?}
    T -->|Não| U[🟦 Erro: Preencha campos obrigatórios.]
    U --> S
    T -->|Sim| V[🟨 Sucesso: Lead CONVERTED. Consumidora + Charge criada.]
    R -->|Não - Descartar| W[🟨 Sucesso: Lead DISCARDED.]
    
    B -->|Configurar DDD| X[🟦 Tela: /painel/distribuicao - Estoque / Equipamentos]
```

### Formato Textual Resumido

**Tela: Dashboard Gestor** (`/painel`)
- KPIs: Minha carteira (Integradores, Clientes, Licenças, Saúde Financeira) + `FlowStepsStrip`
- Menu (`getGestorNavSections`):
  - **Minha carteira:** Resumo da Carteira (`/painel`), Saúde Financeira (`/painel/saude-financeira`), Leads da Região (`/painel/meus-leads`), Extrato de Repasse (`/painel/extrato` — Extrato B2B & Repasse + `DistributionInvoiceSection`)
  - **Integradores:** Meus Integradores (`/painel/integradores`, detalhe em `/painel/gestores/integrador/[integratorId]?aba=financeiro-b2b`), Contestações (`/painel/contestacoes`)
  - **Distribuição / Equipamentos:** Estoque de Distribuição (se `isDistributor`) ou Equipamentos & Pedidos somente leitura (`/painel/distribuicao`)
  - **Equipe interna:** Coordenadores (`/painel/equipe`)

**Decisão: Ação?**
- **Cadastrar Integrador** → Formulário + Canal fixo → **Decisão: CNPJ único?** → Erro/Sucesso + Senha gerada
- **Cadastrar Coordenador** → Formulário → **Decisão: E-mail único?** → Erro/Sucesso
- **Ver Carteira** → Listas filtradas por `manager_id` (RLS)
- **Leads** → Caixa entrada → **Decisão: Qualificar?** → Converter (Org + Charge) ou Descartar
- **DDD** → Apenas visualização (SUPORTE gerencia)

---

## 5. Fluxo: INTEGRADOR

```mermaid
flowchart TD
    A[🟦 Tela: /painel - Dashboard Integrador] --> B{🟨 Decisão: Ação desejada?}
    B -->|Cadastrar Consumidora| C[🟦 Tela: /painel/consumidores - Novo Cliente]
    C --> D[🟦 Formulário: Nome, Tipo, Dia vencimento 1-31, CPF/CNPJ, Endereço, Responsável]
    D --> E{🟨 Decisão: Dados válidos?}
    E -->|Não| F[🟦 Erro: Campos obrigatórios / CPF/CNPJ inválido.]
    F --> D
    E -->|Sim| G[🟨 Sucesso: Consumidora criada.]
    
    B -->|Cadastrar Equipamento| H[🟦 Tela: /painel/equipamentos - Novo Equipamento]
    H --> I[🟦 Formulário: Produto (hardware), Nº Série, Consumidora, Local/Identificação]
    I --> J{🟨 Decisão: S/N único?}
    J -->|Não| K[🟦 Erro: Número de série já cadastrado.]
    K --> I
    J -->|Sim| L[🟦 Tela: Instalação - Geolocalização, Foto (opcional - Zero Imagem)]
    L --> M{🟨 Decisão: Confirmar instalação?}
    M -->|Sim| N[🟨 Sucesso: EquipmentInventory = INSTALADO. Comodato 24m iniciado.]
    
    B -->|Contratar Serviço| O[🟦 Tela: /painel/consumidores - Habilitar Serviço/Licença]
    O --> P[🟦 Seleciona: Consumidora, Equipamento, Serviço (filho), Qtd Licenças]
    P --> Q{🟨 Decisão: LicensePrice vigente existe?}
    Q -->|Não| R[🟦 Erro: Sem preço vigente. Não é possível licenciar.]
    R --> O
    Q -->|Sim| S[🟦 Tela: Confirmação - Valor licença, 1º pagamento integral]
    S --> T{🟨 Decisão: Confirmar contratação?}
    T -->|Sim| U[🟨 Sucesso: ContractItem LIGADO + Charge 1ª parcela emitida.]
    
    B -->|Cobranças| V[🟦 Tela: /painel/financeiro - Cobranças]
    V --> W{🟨 Decisão: Ação na charge?}
    W -->|Reemitir| X[🟨 Sucesso: Nova charge emitida. Nova taxa se ASAAS.]
    W -->|Cancelar| Y[🟦 Tela: Confirma cancelamento]
    Y --> Z{🟨 Decisão: Confirmar?}
    Z -->|Sim| AA[🟨 Sucesso: Charge CANCELADA. Estorno taxa se já paga.]
    
    B -->|Fechamentos| AB[🟦 Tela: /painel/financeiro - Fechamentos]
    AB --> AC{🟨 Decisão: Relatório aguardando pagamento?}
    AC -->|Sim| AD[🟦 Tela: Pagar fechamento - Boleto Asaas SUPORTE]
    AD --> AE{🟨 Decisão: Pagamento confirmado?}
    AE -->|Sim| AF[🟨 Sucesso: Fechamento QUITADO. Equipamentos liberados.]
    AE -->|Não - Vencido| AG[🟥 Bloqueio: AccessBlock INTEGRADOR. Equipamentos não liberados.]
    
    B -->|Funcionários| AH[🟦 Tela: /painel/equipe - Novo Funcionário]
    AH --> AI[🟦 Formulário: Nome, E-mail, CPF, Telefone]
    AI --> AJ{🟨 Decisão: E-mail único?}
    AJ -->|Não| AK[🟦 Erro: E-mail já existe.]
    AK --> AI
    AJ -->|Sim| AL[🟨 Sucesso: Funcionário criado. Senha gerada.]
```

### Formato Textual Resumido

**Tela: Dashboard Integrador** (`/painel`)
- KPIs: Meus clientes, Equipamentos instalados, Licenças ativas, Próximos vencimentos + `FlowStepsStrip`
- Menu (`getIntegratorNavSections`):
  - **Minha operação:** Resumo (`/painel`), Meus Leads (`/painel/meus-leads`), Meus Equipamentos & Pedidos (`/painel/equipamentos`), Clientes (`/painel/consumidores`), Financeiro (`/painel/financeiro`)
  - **Equipe técnica:** Funcionários (`/painel/equipe`)

### Fluxos Resumidos: `PROCESSADOR` e `ESTOQUISTA`
- **`PROCESSADOR` (`/painel/processador`):** acessa o simulador de sinal XEQMATE por conta e itens sem PII (`ProcessorToggleRow` + `ProcessorAccountItemsPanel`), alternando liberação/corte manual; bloqueia automaticamente por inadimplência de comodato (`comodato-overdue-sync.ts`) e aplica corte fail-closed em `DESATIVADO`.
- **`ESTOQUISTA` (`/painel/distribuicao/scanner`):** executa entrada física de hardware via scanner, sem acesso financeiro ou a notificações.

**Decisão: Ação?**
- **Consumidora** → Formulário (dueDay 1-31 livre) → **Decisão: Válido?** → Erro/Sucesso
- **Equipamento** → Produto + S/N único → **Decisão: S/N único?** → Erro/Instalação → **Decisão: Confirmar?** → Sucesso: INSTALADO + Comodato
- **Contratar Serviço** → Consumidora + Equipamento + Serviço + Qtd → **Decisão: Preço vigente?** → Erro/Confirmação → **Decisão: Confirmar?** → Sucesso: ContractItem LIGADO + Charge 1ª parcela (integral)
- **Cobranças** → Lista → Reemitir (nova taxa se ASAAS) / Cancelar (estorno taxa se paga)
- **Fechamentos** → Meus relatórios → **Decisão: Aguardando pagamento?** → Pagar boleto SUPORTE → **Decisão: Pago?** → Sucesso: QUITADO + Liberação / Bloqueio: AccessBlock
- **Funcionários** → Formulário → **Decisão: E-mail único?** → Erro/Sucesso + Senha gerada

---

## 6. Fluxo: CONSUMIDOR FINAL (Pagamento via Asaas)

```mermaid
flowchart TD
    A[🟦 E-mail/SMS: Boleto Asaas recebido] --> B[🟦 Tela: Asaas - Pagamento boleto/PIX/Cartão]
    B --> C{🟨 Decisão: Pagamento realizado?}
    C -->|Não - Vencido| D[🟦 Tela: Asaas - Vencido]
    D --> E{🟨 Decisão: Dias > blockAfterDays?}
    E -->|Sim| F[🟥 Bloqueio: AccessBlock CONTA. Equipamentos bloqueados.]
    E -->|Não| G[🟦 Aguarda pagamento...]
    G --> C
    C -->|Sim| H[🟨 Sucesso: Webhook Asaas PAYMENT_RECEIVED]
    H --> I[🟨 Charge = PAGA. ContractItem = ATIVO.]
    I --> J[🟨 OperationalFeeEntry +R$ 2,00 (se canal ASAAS).]
    J --> K[🟦 E-mail: Confirmação de pagamento + Acesso liberado.]
    K --> L[⬛ Etapa final: Pagamento confirmado → Fim]
```

### Formato Textual

**Tela: E-mail/SMS com Boleto** (enviado pelo Asaas)
- Valor do serviço + **R$ 2,00 taxa** (se canal ASAAS)
- Vencimento = `dueDay` escolhido pelo integrador

**Tela: Asaas - Pagamento**
- Boleto / PIX / Cartão

**Decisão: Pagamento realizado?**
- **Não - Vencido** → **Decisão: Dias > blockAfterDays (política SUPORTE, padrão 5)?**
  - **Sim** → **🟥 Bloqueio: AccessBlock CONTA. Equipamentos bloqueados.**
  - **Não** → Aguarda pagamento
- **Sim** → **🟨 Sucesso: Webhook processado**
  - Charge = PAGA
  - ContractItem = ATIVO
  - OperationalFeeEntry +R$ 2,00 (apenas canal ASAAS)
  - **Tela: E-mail confirmação + Acesso liberado**

**Etapa final: Pagamento confirmado → Fim**

---

## 7. Fluxo: Primeiro Acesso (Troca de Senha Obrigatória)

```mermaid
flowchart TD
    A[🟦 Tela: /entrar - Login com senha gerada] --> B{🟨 Decisão: Credenciais válidas?}
    B -->|Sim| C[🟦 Tela: /primeiro-acesso - Troca obrigatória]
    C --> D[🟦 Formulário: Senha atual (gerada), Nova senha (mín 8), Confirmar]
    D --> E{🟨 Decisão: Nova senha ≥ 8 chars e confere?}
    E -->|Não| F[🟦 Erro: Senha deve ter mínimo 8 caracteres e conferir.]
    F --> D
    E -->|Sim| G[🟨 Sucesso: Senha alterada. Sessão renovada.]
    G --> H[🟦 Tela: /painel - Dashboard do papel]
```

### Formato Textual

**Tela: Login** (senha gerada recebida no cadastro)
**Decisão: Credenciais válidas?** → Sim
**Tela: Troca Obrigatória de Senha** (`/primeiro-acesso`)
- Senha atual (a gerada), Nova senha (mín 8), Confirmar
**Decisão: Nova senha ≥ 8 e confere?**
- **Não** → **🟦 Erro: Mínimo 8 caracteres e devem conferir.** → Volta
- **Sim** → **🟨 Sucesso: Senha alterada.** → Dashboard

---

## 8. Fluxo: Solicitação de Remessa (Integrador → Gestor/SUPORTE)

```mermaid
flowchart TD
    A[🟦 Tela: /painel/equipamentos/solicitacoes/novo] --> B[🟦 Formulário: Produto, Qtd, Consumidora, Kit câmeras?]
    B --> C{🟨 Decisão: Destino = Gestor Distribuidor ou SUPORTE Central?}
    C -->|Gestor Distribuidor| D[🟨 Sucesso: EquipmentRequest → GESTOR_DISTRIBUIDOR. Status: PENDENTE.]
    C -->|SUPORTE Central| E[🟨 Sucesso: EquipmentRequest → SUPORTE_CENTRAL. Status: PENDENTE.]
    D --> F[🟦 Tela: Gestor/SUPORTE - /painel/equipamentos/solicitacoes]
    F --> G{🟨 Decisão: Atender?}
    G -->|Sim - Despachar| H[🟦 Tela: Atender - Seleciona S/Ns disponíveis]
    H --> I{🟨 Decisão: S/Ns conferem?}
    I -->|Sim| J[🟨 Sucesso: Request = ATENDIDO. Inventories = EM_TRANSITO.]
    I -->|Não| K[🟦 Erro: S/N inválido ou indisponível.]
    G -->|Não - Recusar| L[🟦 Tela: Recusar - Motivo]
    L --> M[🟨 Sucesso: Request = RECUSADO. Notas gravadas.]
```

---

## 9. Fluxo: Substituição de Integrador (SUPORTE/Gestor)

```mermaid
flowchart TD
    A[🟦 Tela: /painel/integradores - Ação: Substituir] --> B[🟦 Tela: Selecionar Integrador SAINDO + Integrador ENTRANDO]
    B --> C{🟨 Decisão: Confirmar substituição?}
    C -->|Sim| D[🟨 Sucesso: Transferência auditada. Antes/Depois no AuditLog.]
    D --> E[🟦 Tela: Consumidoras/Contratos/Equipamentos - Mesmo IDs, novo integrador.]
    C -->|Não| A
```

---

## 10. Resumo: Matriz de Telas por Papel

| Tela / Rota | SUPORTE | Estoquista | Processador | Gestor | Coordenador | Integrador | Funcionário |
|-------------|:-------:|:----------:|:-----------:|:------:|:-----------:|:----------:|:-----------:|
| `/entrar`, `/primeiro-acesso` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `/painel` (Dashboard + `FlowStepsStrip`) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `/painel/integradores` | ✅ C/R/U/D | — | — | ✅ C/R/U/D (carteira) | ✅ R | — | — |
| `/painel/gestores`, `/painel/gestores/integrador/[integratorId]` | ✅ R/U | — | — | ✅ R (aba `financeiro-b2b`) | — | — | — |
| `/painel/custodia`, `/painel/rotas-ddd` | ✅ R/U | — | — | — | — | — | — |
| `/painel/equipe` (Coordenadores / Funcionários) | — | — | — | ✅ C/R/U/D | — | ✅ C/R/U/D | — |
| `/painel/consumidores` / `/painel/carteira-consumidores` | ✅ R | — | — | ✅ R (carteira) | ✅ R (delegado) | ✅ C/R/U/D | ✅ R (delegado) |
| `/painel/equipamentos` | — | — | — | — | — | ✅ C/R/U/D | ✅ R |
| `/painel/distribuicao` | ✅ C/R/U/D | ✅ R/U | — | ✅ R/U (distrib.) / R (carteira) | — | — | — |
| `/painel/distribuicao/scanner` | ✅ C | ✅ C | — | — | — | — | — |
| `/painel/financeiro` | — | — | — | — | — | ✅ C/R/U | — |
| `/painel/financeiro-executivo`, `/painel/faturamento`, `/painel/apuracao` | ✅ C/R/U | — | — | — | — | — | — |
| `/painel/saude-financeira`, `/painel/extrato`, `/painel/contestacoes` | — | — | — | ✅ R/U (B2B) | — | — | — |
| `/painel/leads`, `/painel/meus-leads` | ✅ C/R/U/D (`/leads`) | — | — | ✅ R/U (`/meus-leads`) | ✅ R/U (`/meus-leads`) | ✅ R/U (`/meus-leads`) | — |
| `/painel/configuracoes` (**Setup** + aba Usuários) | ✅ C/R/U/D | — | — | — | — | — | — |
| `/painel/integracoes`, `/painel/simulador`, `/painel/auditoria` | ✅ C/R/U | — | — | 🟥 Bloqueio | 🟥 Bloqueio | 🟥 Bloqueio | 🟥 Bloqueio |
| `/painel/processador` | — | — | ✅ R/U (sinal) | 🟥 Bloqueio | 🟥 Bloqueio | 🟥 Bloqueio | 🟥 Bloqueio |
| `/painel/notificacoes` | ✅ R/U | — | — | ✅ R/U | ✅ R/U | ✅ R/U | ✅ R/U |
| `/termos`, `/privacidade`, `/academy` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `/api/leads/ingest` | ✅ (segredo) | — | — | — | — | — | — |
| `/api/webhooks/asaas`, `/api/webhooks/asaas/[slug]` | ✅ (HMAC) | — | — | — | — | ✅ (próprio) | — |
| `/api/v1/entitlements/verify` | ✅ (HMAC) | — | ✅ (HMAC) | — | — | — | — |

---

## 11. Estados de Tela Comuns (Padrão)

| Estado | Componente | Exemplo |
|--------|------------|---------|
| **Carregando** | `Suspense` + `loading.tsx` | Skeleton tables, spinners em botões |
| **Vazio** | `EmptyState` | "Nenhum integrador cadastrado. [Cadastrar primeiro]" |
| **Erro** | `error.tsx` global + `useActionState` | "Credenciais inválidas.", "CNPJ já cadastrado." |
| **Sucesso** | Toast (`sonner`) + `useActionState` | "Integrador criado. Senha: XxXxXx" |
| **Confirmação** | `Dialog` (shadcn) | "Confirmar exclusão? Esta ação não pode ser desfeita." |
| **Permissão** | `checkPermission` + `assertAuthorized` | Redireciona para `/painel` com toast "Acesso negado" |

---

**Fim do Fluxo do Usuário v1.3**  
**Próxima revisão:** Ao concluir F7 (Go-live / Produção) — validar jornadas finais com Product Owner.