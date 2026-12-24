# Anexo Comum de Tratamento de Dados Pessoais (DPA — Cláusulas de Operador)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

Este Anexo (`ANEXO_OPERADOR_DADOS`) integra os Contratos **(a)** KHROMA ↔ Fornecedor terceiro, **(b)** KHROMA ↔ Gestor, **(c)** KHROMA ↔ Integrador, **(d)** Aditivo Gestor ↔ Integrador e **(f)** BE SMART LTDA (Omni Sistemas) ↔ KHROMA. Em caso de conflito sobre proteção de dados pessoais, **prevalece este Anexo**.

---

## Cláusula 1 — Matriz Única de Papéis (Sem Alternância Terminológica)

| Contrato | Controlador | Operador / Suboperador vinculado | Mecanismo jurídico |
|---|---|---|---|
| **(c) KHROMA ↔ Integrador** | **Integrador** | **KHROMA** (operadora direta) | Instrução direta do Integrador |
| **(d) Aditivo Gestor ↔ Integrador** | **Integrador** | **Gestor** (**suboperador vinculado por autorização expressa do Controlador**) | Autorização expressa do Integrador ao Gestor da sua carteira |
| **(b) KHROMA ↔ Gestor** | **Integrador** (não signatário) | **Gestor** (**suboperador vinculado por autorização expressa do Controlador**) | A KHROMA repassa as instruções recebidas em (c), vinculando o Gestor por escrito e de forma rastreável |
| **(a) KHROMA ↔ Fornecedor terceiro** | **Integrador** (não signatário) | **Fornecedor terceiro** (suboperador apenas nos fluxos delegados no Anexo IV de (a)) | Nos fluxos próprios de produto/mídia/biometria, atua como **controlador independente** (Cl. 15) |
| **(f) BE SMART LTDA ↔ KHROMA** | **Integrador** (dados de consumidor) / **KHROMA** (dados de parceiros e leads) | **BE SMART LTDA / Omni Sistemas** (**suboperadora técnica** quanto a consumidor; **operadora técnica** quanto a parceiros/leads) | Contrato SaaS + instruções documentadas pela KHROMA |

---

## Cláusula 2 — Instruções, Vedação de Uso Próprio e Não Aliciamento
2.1. O operador/suboperador trata Dados do Consumidor exclusivamente para: (i) hospedar e operar a Plataforma; (ii) prestar suporte técnico e operacional; (iii) apurar licenças, comodatos (`⚖`) e participações; (iv) cumprir obrigação legal.
2.2. É vedado utilizar Dados do Consumidor para marketing, venda cruzada, perfilamento, treinamento de IA, captação direta (não aliciamento) ou qualquer finalidade própria. O descumprimento converte o infrator em **controlador** do tratamento irregular.
2.3. Dados estritamente agregados e anonimizados, sem possibilidade de reidentificação, podem ser usados para operação técnica e segurança `⚖`.

---

## Cláusula 3 — Acesso Autorizado e Vedação de Conteúdo Proibido
3.1. O Integrador autoriza expressamente o acesso pelo aplicativo a Dados do Consumidor (inclusive CPF/CNPJ e geolocalização) pelo **`SUPORTE` da KHROMA** e pelo **`GESTOR` da sua carteira** (suboperador vinculado), com registro de leitura sensível em `AuditLog` (`READ_CONSUMER_SENSITIVE_DATA`, sem CPF em claro no log).
3.2. `COORDENADOR` não possui `conta:read` no RBAC atual; `FUNCIONARIO` opera sob responsabilidade direta e obrigação trabalhista do Integrador. `⚖` Recomenda-se mascaramento padrão de CPF com revelação sob demanda registrada.
3.3. **Vedação contratual expressa:** É proibido inserir **imagem, vídeo, áudio, biometria ou dados de saúde** em campos livres, observações ou anexos do CRM.

---

## Cláusula 4 — Segurança e Subcontratados
4.1. As partes mantêm medidas técnicas e administrativas proporcionais ao risco (LGPD, art. 46), conforme o **Apêndice B**.
4.2. Ficam autorizados os subcontratados do **Apêndice C**. Inclusão ou troca relevante será avisada com **15 dias** de antecedência, cabendo oposição fundamentada em risco à proteção de dados.

---

## Cláusula 5 — Transferência Internacional
Transferências internacionais observam o art. 33 da LGPD e as cláusulas-padrão da ANPD (Res. CD/ANPD nº 19/2024). Regiões efetivas confirmadas: **Vercel `gru1` (`sa-east-1`)** e **Neon PostgreSQL (`sa-east-1`)**. `⚖` Confirmar região do provedor de e-mail transacional antes de `VIGENTE`.

---

## Cláusula 6 — Quadro Único de Incidentes
6.1. O operador/suboperador comunica ao controlador (e, em suboperação, à KHROMA) em **24h–48h** da ciência do incidente, informando natureza, dados/titulares afetados, medidas de contenção e riscos.
6.2. Cabe ao controlador avaliar e efetuar a comunicação à ANPD e aos titulares no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral de 3 dias úteis). Nenhuma manifestação pública citando a outra parte será feita sem autorização, salvo exigência legal.

---

## Cláusula 7 — Retenção Segregada, Devolução e Eliminação
7.1. **Logs técnicos e registros de acesso** (`sessões`, `login_attempts`): **12 meses** (mínimo legal 6 meses — Marco Civil art. 15). Para `AuditLog`, retenção de **5 anos** (alinhada a `docs/glossario.md` §5, salvaguarda e auditoria `⚖`).
7.2. **Registros cadastrais, contratuais, cobranças (`Charge.totalAmount`) e provas de aceite** (`Acceptance`): **vigência + 5 anos** (prazo prescricional civil/consumo) e documentos fiscais por **5 anos** (CTN).
7.3. **Término do contrato:** devolução ou transferência estruturada ao novo responsável e eliminação de cópias ativas em até **30 dias** (backups em ciclo de até **90 dias**), salvo guarda exigida por lei. Na troca de Gestor ou Integrador, o acesso anterior é encerrado imediatamente.

---

## Cláusula 8 — Direitos dos Titulares, Auditoria e Responsabilidade
8.1. Pedidos de titulares recebidos pelo operador são encaminhados ao controlador em até **3 dias úteis**, com suporte técnico para cumprimento do prazo de **15 dias** (LGPD, art. 19, II).
8.2. O operador auxilia em RIPD/LIA (geolocalização e menores) e fiscalizações da ANPD, admitindo questionário anual e auditoria razoável (aviso de **15 dias**, sob sigilo).
8.3. Responsabilidade conforme LGPD arts. 42–45, com direito integral de regresso entre as partes. **Dolo, fraude, violação de sigilo e incidentes graves de dados não ficam sujeitos a teto indenizatório.**

---

## Cláusula 9 — Controladores Independentes e Menores
9.1. Cada parte é controladora independente dos dados que trata para finalidade própria (KHROMA quanto a parceiros/leads; Fornecedor terceiro quanto a mídia/biometria própria fora do CRM). Quanto ao **Asaas**, no canal `ASAAS` KHROMA atua como **controlador independente** de pagamentos; no canal **`INTEGRADOR_ASAAS`** (conta própria do Integrador), a KHROMA atua como **operadora/integradora técnica** transmitindo `name`, `cpfCnpj`, `email` e `phone` sob instrução do Integrador controlador (com credencial `apiKeyEncrypted` em AES-256-GCM), atuando o Asaas como **operador/subcontratado de pagamento do Integrador**, sem prejuízo de suas obrigações regulatórias/PLD próprias.
9.2. Menores com Direito de Uso (`GuardianLink`) exigem autorização específica e **verificação de autoria/legitimidade do responsável legal** (não apenas declaração simples), no melhor interesse do menor (LGPD, art. 14) `⚖`.

---

## Apêndice A — Categorias de Dados
- **Tratados:** nome/razão social, CPF/CNPJ (`document_encrypted`/`document_hash` e `responsible_cpf_encrypted`/`responsible_cpf_hash` — colunas plaintext removidas em `20261224180000`), contato, endereço/CEP, responsável (PJ), geolocalização de instalação em `ContractItem` (`location_checkins` não duplica `latitude`/`longitude`), contrato, Direitos de Uso, cobranças (`Charge.totalAmount` vedado ao `GESTOR` em `INTEGRADOR_ASAAS`) e vínculos de responsáveis (`GuardianLink` cifrados).
- **Vedados no CRM:** imagem, vídeo, áudio, biometria e dados de saúde (inclusive em campos livres ou anexos).

## Apêndice B — Segurança Mínima
- TLS em trânsito; criptografia do provedor de banco em repouso; AES-256-GCM em aplicação para organizações, `GuardianLink`, credenciais `apiKeyEncrypted` (`INTEGRADOR_ASAAS`) e **integralidade dos cadastros de `ConsumerAccount`** (colunas plaintext `document` e `responsible_cpf` removidas definitivamente em `74889ab`).
- Hash `argon2id`, lockout, MFA, RBAC, RLS least-privilege por comando com `FORCE ROW LEVEL SECURITY` (incluindo `ddd_routes`, compliance, notificações e `INTEGRADOR_ASAAS`), e `AuditLog` append-only com `READ_CONSUMER_SENSITIVE_DATA`.

## Apêndice C — Cadeia de Suboperação e Contatos

| Entidade | Serviço | País / região | Papel LGPD |
|---|---|---|---|
| **BE SMART LTDA (Omni Sistemas)** — CNPJ 55.405.487/0001-84 | Desenvolvimento, licenciamento SaaS do CRM e integração Omni | Brasil (Curitiba/PR) | **Suboperadora técnica** (consumidor) / **Operadora técnica** (parceiros/leads) |
| Vercel Inc. | Hospedagem da aplicação | Brasil (`gru1` / `sa-east-1`) | Subcontratada de infra |
| Neon | Banco PostgreSQL | Brasil (`sa-east-1`) | Subcontratada de infra |
| `[● provedor de e-mail]` | E-mails transacionais | `[● confirmar região]` `⚖` | Subcontratada de infra |
| Asaas Gestão Financeira S.A. | Pagamentos (boleto, Pix, cartão) | Brasil | **Controlador independente** (`ASAAS` KHROMA) / **Operador de pagamento do Integrador** (`INTEGRADOR_ASAAS`, salvo deveres PLD/regulatórios) |

### Serviços / APIs externas sem PII de negócio *(não sujeitos ao aviso prévio da Cl. 4.2)*

| Serviço | Finalidade | Dados trafegados |
|---|---|---|
| BrasilAPI (`brasilapi.com.br`) | Geocodificação de CEP | Apenas os 8 dígitos do CEP (cache `cep_coordinates`: 90 dias positivo / 7 dias negativo) |
| OpenStreetMap (`tile.openstreetmap.org`) | Tiles de mapa em `/painel/simulador` | Nenhum dado pessoal de negócio (apenas eventual IP técnico do navegador ao carregar tiles) |

- **DPO KHROMA:** [● nome], [● e-mail]
- **Contato BE SMART LTDA (Omni Sistemas):** [● e-mail oficial] · Av. República Argentina, 2773 – Portão, Curitiba/PR, CEP 80610-265
- **Encarregado do Integrador / Gestor / Fornecedor:** [● no cadastro]
