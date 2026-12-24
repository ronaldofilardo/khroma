# Pacote Jurídico — KHROMA CRM

> **AVISO DE MINUTA (`PENDENTE_VALIDACAO_JURIDICA`):** Versão 1.2 · Atualizada em 24/12/2026. Todas as minutas deste diretório aguardam revisão e aprovação por advogado inscrito na OAB (com apoio tributário e trabalhista). Não constituem parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de promover para `VIGENTE`.

---

## 1. Arquitetura Jurídica da Cadeia

```text
BE SMART LTDA (nome fantasia: Omni Sistemas) — CNPJ 55.405.487/0001-84
Av. República Argentina, 2773 – Portão, Curitiba/PR, CEP 80610-265
  │  Contrato (f) SaaS + Integração Omni (por usuário/assinatura e repasse via NF)
  ▼
KHROMA (perfil SUPORTE) — Operadora Comercial [● razão social/CNPJ KHROMA]
  ├── Contrato (a): KHROMA ↔ Empresas / Fornecedores terceiros (Martes, MKT, Lux, etc.)
  ├── Contrato (b): KHROMA ↔ Gestor
  ├── Contrato (c): KHROMA ↔ Integrador (contrato-mãe)
  │     └── Contrato (d): Aditivo de Adesão à Carteira (Gestor ↔ Integrador, se managerId ≠ null)
  └── Integrador ↔ Cliente Final: Contrato (e) Consumidor ou Empresarial
```

- **Omni Sistemas:** A "Omni" citada nas integrações do sistema é a própria **BE SMART LTDA (Omni Sistemas)** e recebe pagamento/repasse da KHROMA **mediante emissão de Nota Fiscal** (sem split automático, D-12), regulada no **Contrato (f)** (`10-contrato-saas-besmart-khroma.md`).
- **Remoção de `SPE`:** O termo `SPE` foi substituído integralmente por **Fornecedor** (`FORNECEDOR @map("SPE")` no banco para compatibilidade zero downtime).

---

## 2. Índice de Documentos

| Arquivo | Instrumento | Natureza / Aplicação |
|---|---|---|
| [01-termos-de-uso-plataforma.md](./01-termos-de-uso-plataforma.md) | Termos de Uso Modulares (Gerais + Anexos A–G) | Perfis com login (exceto `ESTOQUISTA`), Política Interna do `SUPORTE`, Visitante e nota sobre `DIREITO_USO` |
| [02-politica-de-privacidade.md](./02-politica-de-privacidade.md) | Política de Privacidade Pública + Cookies | Visitantes, leads, usuários parceiros, representantes de PJ e resumo aos clientes finais |
| [03-anexo-operador-dados-dpa.md](./03-anexo-operador-dados-dpa.md) | Anexo Comum de Operador de Dados (DPA) | Comum aos contratos (a), (b), (c), (d) e (f), com Apêndices A, B e C |
| [04-contrato-a-khroma-fornecedor.md](./04-contrato-a-khroma-fornecedor.md) | Contrato (a) — KHROMA ↔ Fornecedores terceiros | Fabricantes, provedores de produto e integrações terceiras (Martes, MKT, Lux — **exceto Omni**) |
| [05-contrato-b-khroma-gestor.md](./05-contrato-b-khroma-gestor.md) | Contrato (b) — KHROMA ↔ Gestor | Gestão de carteira, apuração `PREVISTO → PAGO → CONCILIADO`, coordenadores e DPA |
| [06-contrato-c-khroma-integrador.md](./06-contrato-c-khroma-integrador.md) | Contrato (c) — KHROMA ↔ Integrador | Contrato-mãe de revenda/licenciamento, Direito de Uso 1:1, cobrança, comodato (`⚖`), *fail-safe* e DPA |
| [07-contrato-d-aditivo-gestor-integrador.md](./07-contrato-d-aditivo-gestor-integrador.md) | Contrato (d) — Aditivo de Adesão à Carteira | Vinculado ao Contrato (c); exigido somente quando `Organization.managerId !== null` |
| [08-contrato-e-integrador-cliente-consumidor.md](./08-contrato-e-integrador-cliente-consumidor.md) | Contrato (e) — Consumidor (`CONTRATO_CONSUMIDOR`) | `RESIDENCIA` e `CONDOMINIO` residencial/misto (CDC pleno, sem renovação automática onerosa), + Aviso e Termo Direito de Uso |
| [09-contrato-e-integrador-cliente-empresarial.md](./09-contrato-e-integrador-cliente-empresarial.md) | Contrato (e) — Empresarial (`CONTRATO_CONSUMIDOR_EMPRESARIAL`) | `EMPRESA` e `INDUSTRIA` (B2B), + Aviso e Termo Direito de Uso |
| [10-contrato-saas-besmart-khroma.md](./10-contrato-saas-besmart-khroma.md) | Contrato (f) — BE SMART LTDA (Omni Sistemas) ↔ KHROMA | Licenciamento SaaS por usuário/assinatura + integração própria Omni (repasse via NF), IP do software e suboperação técnica |

---

## 3. Mapeamento para `LegalDocumentType` no Sistema

| `LegalDocumentType` | Documento / Anexo | Perfis com aceite obrigatório (`AcceptanceGate`) |
|---|---|---|
| `TERMOS_DE_USO` | 01 — Termos Gerais da Plataforma | `GESTOR`, `COORDENADOR`, `INTEGRADOR`, `FUNCIONARIO` |
| `POLITICA_PRIVACIDADE` | 02 — Política de Privacidade Pública | `GESTOR`, `COORDENADOR`, `INTEGRADOR`, `FUNCIONARIO` |
| `TERMOS_ANEXO_GESTOR` | 01 — Anexo A (Gestor) | `GESTOR` |
| `TERMOS_ANEXO_COORDENADOR` | 01 — Anexo B (Coordenador) | `COORDENADOR` |
| `TERMOS_ANEXO_INTEGRADOR` | 01 — Anexo C (Integrador) | `INTEGRADOR` |
| `TERMOS_ANEXO_FUNCIONARIO` | 01 — Anexo D (Funcionário) | `FUNCIONARIO` |
| `POLITICA_INTERNA_SUPORTE` | 01 — Anexo E (Política Interna do SUPORTE) | `SUPORTE` (bloqueia negócio; mantém `compliance:manage` e MFA liberados) |
| `CONTRATO_FORNECEDOR` | 04 — Contrato (a) | Assinatura/aceite do representante do Fornecedor terceiro |
| `CONTRATO_GESTOR` | 05 — Contrato (b) | `GESTOR` (com `commercialSnapshot`) |
| `CONTRATO_INTEGRADOR` | 06 — Contrato (c) | `INTEGRADOR` (com `commercialSnapshot`) |
| `CONTRATO_GESTOR_INTEGRADOR` | 07 — Contrato (d) Aditivo de Adesão | `INTEGRADOR` **somente se** `Organization.managerId !== null` |
| `CONTRATO_CONSUMIDOR` | 08 — Contrato (e) Consumidor | Cliente final (`RESIDENCIA` / `CONDOMINIO`) — sem login |
| `CONTRATO_CONSUMIDOR_EMPRESARIAL` | 09 — Contrato (e) Empresarial | Cliente final (`EMPRESA` / `INDUSTRIA`) — sem login |
| `ANEXO_OPERADOR_DADOS` | 03 — DPA Comum | Parte integrante dos Contratos (a), (b), (c), (d) e (f) |
| `TERMO_DIREITO_USO` | 08/09 — Termo curto Direito de Uso | Pessoa física com Direito de Uso — sem login |
| `AUTORIZACAO_RESPONSAVEL` | 08 — Termo de menor (`GuardianLink`) | Responsável legal — quando houver menor |

> **Nota sobre `ESTOQUISTA`:** Excluído do fluxo de aceite eletrônico por não acessar dados pessoais de consumidores finais; regido pelo vínculo com quem o emprega.

---

## 4. Mapa Consolidado de Papéis LGPD e Retenção Segregada

| Dado | Controlador | Cadeia de Operação / Suboperação | Retenção adotada |
|---|---|---|---|
| Cliente final (`ConsumerAccount` — apenas `*Encrypted`/`*Hash`, sem colunas plaintext desde `74889ab` — e coordenadas em `ContractItem`; `location_checkins` não duplica `latitude`/`longitude`) | **Integrador** | KHROMA (operadora) → **BE SMART LTDA / Omni Sistemas** (suboperadora técnica) → infra (Vercel `gru1` / Neon `sa-east-1` / e-mail); **Gestor** (suboperador vinculado por autorização expressa do Integrador, sem acesso a valores de `INTEGRADOR_ASAAS`) | Vigência do contrato; eliminação em 30 dias (backups até 90 dias), salvo guarda fiscal (5 anos). Avisos lidos na central in-app: retenção visual de 30 dias |
| Menor com Direito de Uso (`GuardianLink`) | **Integrador** | Mesma cadeia acima (exige consentimento específico verificado — LGPD art. 14) | Idem ou até revogação |
| Pagamentos (boleto, Pix, cartão) | **Asaas** (independente no canal `ASAAS` KHROMA; operador de pagamento do Integrador no canal `INTEGRADOR_ASAAS`, sem prejuízo de deveres regulatórios/PLD próprios) | KHROMA (integradora técnica com `apiKeyEncrypted` no canal `INTEGRADOR_ASAAS`) e Integrador (referências/status; retenção de `Charge.totalAmount` e `AuditLog` por 5 anos para salvaguarda/auditoria `⚖`) | Prazos Asaas e fiscal (5 anos) |
| Serviços externos sem PII (`BrasilAPI` / `OpenStreetMap`) | — | `BrasilAPI` recebe apenas os 8 dígitos do CEP (cache `cep_coordinates`); `OpenStreetMap` fornece tiles de mapa no navegador (eventual exposição técnica de IP ao carregar tiles) | Cache CEP: 90 dias positivo / 7 dias negativo |
| Usuários parceiros, representantes e leads | **KHROMA** | **BE SMART LTDA / Omni Sistemas** (operadora técnica) → infra | **Logs técnicos/acesso: 12 meses** (Marco Civil art. 15 >= 6 meses). **Cadastro, contratos e provas de aceite: vigência + 5 anos** (prazo prescricional/fiscal). Leads: até 24 meses sem interação `⚖` |
| Imagem, vídeo, áudio, biometria e saúde | **Não tratados no CRM** | Proibida inserção em campos livres ou anexos | Se tratados em produto terceiro, o controlador do produto responde (LGPD art. 11) |

**Quadro único de incidentes:** Operador/suboperador comunica ao controlador em **24h–48h** da ciência → Controlador avalia e comunica à ANPD e aos titulares no **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral de 3 dias úteis).

---

## 5. Lista Curta de Pendências Externas (`⚖` e `[●]`)

1. **Dados pendentes da KHROMA e infra:** razão social, CNPJ, endereço e e-mail oficial da **KHROMA**; e-mail oficial da **BE SMART LTDA**; nome/e-mail do **DPO**; e provedor de e-mail transacional. Regiões confirmadas em produção: **Vercel `gru1` (`sa-east-1`)** e **Neon PostgreSQL (`sa-east-1`)** (Res. CD/ANPD 19/2024).
2. **Comodato vs. `ComodatoCharge` (`⚖` crítico jurídico + tributário):** as minutas adotam **comodato gratuito acessório ao serviço (CC art. 579)**, mas o sistema atual possui `ComodatoCharge`/`ComodatoPriceVersion` com parcelas destacadas e multa de 20%. Alinhar produto/UI/fiscal (embutir no serviço ou reclassificar para locação) antes de promover para `VIGENTE`.
3. **Natureza jurídica e tributária (`⚖`):** enquadramento de (a)/(b)/(c) (distribuição vs. representação comercial Lei 4.886/1965 vs. risco de franquia Lei 13.966/2019), repasse/NF/estorno sem split (D-12), e desmembramento opcional de (a) (Fornecimento vs. Integração Técnica de APIs).
4. **Menores (`GuardianLink`), geolocalização e cookies (`⚖`):** mecanismo de verificação de legitimidade do responsável legal, RIPD/LIA para geolocalização em `RESIDENCIA`, aviso trabalhista para `FUNCIONARIO` e inventário de cookies em produção.
5. **Assinatura eletrônica e prazos B2B (`⚖`):** confirmar se a prova eletrônica atual basta ou se (a)/(b)/(c)/(f) exigirão assinatura avançada/ICP-Brasil ou testemunhas (Lei 14.063/2020), e validar prazos B2B sugeridos (`[● 15/30/48/60/90]` dias, `[● 3]` anos sigilo, `[● 12]` meses teto).
