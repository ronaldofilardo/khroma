# Contrato (a) — KHROMA ↔ Empresa / Fornecedor Terceiro

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB (e tributarista). Não constitui parecer jurídico. Preencher campos `[●]` e validar itens `⚖` antes de `VIGENTE`.

> **Exclusão expressa da Omni Sistemas:** A integração própria **Omni** pertence à desenvolvedora do CRM **BE SMART LTDA (Omni Sistemas)** e é regida exclusivamente pelo **Contrato (f)** (`10-contrato-saas-besmart-khroma.md`). Este Contrato (a) aplica-se apenas a **fornecedores e integrações terceiras** (como **Martes, MKT, Lux** e demais fabricantes/provedores). `⚖` Avaliar desmembrar esta minuta em duas: (1) **Fornecimento e Participação** vs. (2) **Integração Técnica de APIs**.

---

## Cláusula 1 — Partes e Definições
**CONTRATANTE/DISTRIBUIDORA:** **[● razão social da KHROMA]**, CNPJ nº **[●]**, sede em **[●]**, e-mail oficial **[●]** ("KHROMA").
**FORNECEDORA:** **[● razão social da Empresa/Fornecedor terceiro]**, CNPJ nº **[●]**, sede em **[●]**, representada por **[●]**, e-mail oficial **[●]** ("FORNECEDORA").

**Definições:** Produto/Serviço (itens no catálogo); Participação (`ProductParticipation` / `repassAmount`); Integração (APIs/Outbox com terceiros como Martes, MKT, Lux); Consumidor (cliente final do Integrador); Anexo DPA (`ANEXO_OPERADOR_DADOS`).

---

## Cláusula 2 — Objeto e Natureza da Relação
2.1. Regula a disponibilização, distribuição, licenciamento e/ou integração técnica dos Produtos e Serviços da FORNECEDORA na Plataforma KHROMA CRM, bem como a apuração de eventual Participação.
2.2. Partes independentes, sem sociedade, vínculo de emprego, mandato geral ou franquia (Lei nº 13.966/2019). `⚖` Confirmar enquadramento (distribuição, licenciamento, agência ou parceria atípica) e exclusividade.

---

## Cláusula 3 — Preço, Participação, Reajuste e Mora
3.1. Preços de referência e Participação da FORNECEDORA constam do **Anexo I**, congelado na assinatura. O preço final ao Consumidor é livremente definido pelo Integrador (sem fixação vertical).
3.2. Participação apurada sobre licenças/faturamentos efetivamente liquidados (sem split automático, D-12), paga mediante emissão de Nota Fiscal, com retenções legais `⚖` e direito de contestação em **[● 15]** dias. `⚖` Definir estorno em cancelamentos/inadimplência.
3.3. Reajuste anual pelo **IPCA (IBGE)** com aviso de **30 dias** (Lei nº 10.192/2001). Mora: multa de **2%** + juros legais (CC art. 406, Lei nº 14.905/2024) e correção pelo IPCA *(sem bis in idem; alternativa 1% a.m. + IPCA quando pactuado `⚖`)*.

---

## Cláusula 4 — Fornecimento, Garantia, RMA e Regresso (CDC)
4.1. A FORNECEDORA responde pela conformidade técnica, estoque, garantia de fábrica, RMA e logística reversa de vício do produto (**Anexo VI**).
4.2. Perante o consumidor final vale a solidariedade do CDC (arts. 12–18). Entre as partes, fica assegurado **direito integral de regresso** contra quem originou o defeito ou vício, incluindo recall e indenizações.

---

## Cláusula 5 — SLA e Integração Técnica (APIs Terceiras)
5.1. Disponibilidade, suporte de 2º nível e janelas de manutenção (**[● 48]** horas de aviso) seguem o **Anexo II**.
5.2. Credenciais, rotação de chaves e aviso prévio de breaking changes (**[● 30]** dias) seguem o **Anexo III**.

---

## Cláusula 6 — Proteção de Dados e Separação de Dados Sensíveis (LGPD)
6.1. O KHROMA CRM **não processa imagem, vídeo, áudio, biometria nem dados de saúde**, sendo **expressamente proibido** inserir tais dados em campos livres ou anexos.
6.2. Se o Produto/Serviço da FORNECEDORA tratar dados sensíveis (LGPD, art. 11), a **FORNECEDORA responde exclusivamente** como controladora independente por base legal, segurança e incidentes.
6.3. Nos fluxos em que receber Dados do Consumidor sob instrução, aplica-se integralmente o **Anexo DPA (`ANEXO_OPERADOR_DADOS`)**, na posição de suboperadora autorizada (**Anexo IV** mapeia cada fluxo). Os pedidos de compra consolidados (`PurchaseOrder`, F40) exportados à FORNECEDORA contêm exclusivamente **código, produto e quantidade**, sem qualquer dado pessoal ou comercial de Gestor, Integrador ou Cliente final.
6.4. Incidentes: comunicação à KHROMA em **24h–48h** da ciência para viabilizar aviso ao Integrador controlador e cumprimento do **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis).

---

## Cláusula 7 — Propriedade Intelectual, Sigilo e Não Aliciamento
7.1. Licença limitada de uso de marcas/materiais durante a vigência; vedada engenharia reversa.
7.2. Sigilo de preços, margens e carteira por **[● 3]** anos pós-término; vedado aliciar diretamente Integradores ou clientes da rede KHROMA (`⚖` validar limites concorrenciais).

---

## Cláusula 8 — Prazo, Rescisão e Foro
8.1. Vigência de **[● 12/24]** meses, renovação automática salvo aviso de **[● 30/60]** dias; cura de justa causa em **[● 15]** dias; transição de suporte/peças aos clientes ativos por **[● 90/180]** dias.
8.2. Conformidade anticorrupção (Lei nº 12.846/2013); prova eletrônica (Lei nº 14.063/2020 `⚖`).
8.3. Lei brasileira; **mediação prévia**; frustrada, foro da comarca de **Curitiba/PR**.

---

## Anexos
- **Anexo I:** Catálogo, preços e Participação (`ProductParticipation` / `repassAmount`).
- **Anexo II:** SLA e canais de suporte.
- **Anexo III:** Especificação técnica de API/Outbox (terceiros).
- **Anexo IV:** Mapa de fluxos de dados e papéis LGPD.
- **Anexo V:** `ANEXO_OPERADOR_DADOS`.
- **Anexo VI:** Procedimentos de garantia, RMA e recall.
