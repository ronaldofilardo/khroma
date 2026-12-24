# Contrato (b) — KHROMA ↔ Gestor

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB (e tributarista). Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

---

## Cláusula 1 — Partes e Definições
**KHROMA:** **[● razão social da KHROMA]**, CNPJ nº **[●]**, sede em **[●]**, e-mail oficial **[●]**.
**GESTORA:** **[● razão social da PJ Gestora]**, CNPJ nº **[●]**, sede em **[●]**, representada por **[●]**, e-mail oficial **[●]**.

**Definições:** Carteira (Integradores vinculados); Coordenador (preposto/empregado da GESTORA com perfil `COORDENADOR`); Integrador (PJ parceira do Contrato (c)); Apuração (`PREVISTO → PAGO → CONCILIADO`); Distribuidor (`isDistributor = true`); Anexo DPA (`ANEXO_OPERADOR_DADOS`).

---

## Cláusula 2 — Objeto e Natureza da Relação
2.1. Regula a gestão comercial e o apoio operacional de uma Carteira de Integradores pela GESTORA, utilizando o KHROMA CRM, e a apuração da participação remuneratória devida.
2.2. Partes independentes, sem vínculo empregatício. `⚖` **Decisão obrigatória:** qualificar entre distribuição, agência/representação comercial (Lei nº 4.886/1965) ou parceria atípica.
2.3. Não constitui franquia (Lei nº 13.966/2019). `⚖` Revisar se houver marca, método e exclusividade territorial por DDD em conjunto.

---

## Cláusula 3 — Carteira, Território e Substituição
3.1. A Carteira é composta pelos Integradores vinculados no cadastro da Plataforma (Anexo V informativo). `⚖` Definir critério territorial (DDD/região), eventual exclusividade e metas.
3.2. Quando Distribuidora (`isDistributor`), a GESTORA cumpre as regras de custódia, despacho e inventário do Estoque Regional.
3.3. **Substituição:** encerrado o vínculo, a Carteira e o histórico são preservados e transferidos a outro Gestor ou custódia da KHROMA, encerrando-se imediatamente os acessos da GESTORA e de seus Coordenadores.

---

## Cláusula 4 — Participação, Apuração, Reajuste e Mora
4.1. Participação calculada sobre licenças/faturamentos quitados da Carteira com base na **tabela e licenças KHROMA** (`commissionPercent`, `ProductParticipation`), congelada no **Anexo I** (`commercialSnapshot`) — não sobre o preço final cobrado pelo Integrador ao cliente.
4.2. **Sem split automático (D-12):** apuração manual evoluindo pelos estados **`PREVISTO → PAGO → CONCILIADO`**. Contestação fundamentada em **[● 15]** dias. `⚖` Definir estorno em cancelamento/inadimplência.
4.3. Pagamento condicionado à emissão de Nota Fiscal pela GESTORA, observadas retenções legais `⚖`.
4.4. Mora: multa de **2%** + juros legais (CC art. 406, Lei nº 14.905/2024) e correção pelo IPCA *(sem bis in idem; alternativa 1% a.m. + IPCA quando pactuado `⚖`)*.

---

## Cláusula 5 — Obrigações das Partes
5.1. **GESTORA:** apoiar Integradores da Carteira; cumprir Termos Gerais e Anexo A; cadastrar/instruir/revogar `COORDENADOR`es no mesmo dia do desligamento; respeitar a **livre formação de preço** pelo Integrador; **não aliciar** clientes finais de Integradores.
5.2. **KHROMA:** disponibilizar Plataforma, relatórios da Carteira, extratos e painel de **Saúde Financeira do Gestor** (`list_gestor_charge_health` — apenas contagens e estados agregados de adimplência, **sem acesso** a `Charge.totalAmount` nem aos valores cobrados pelo Integrador em `INTEGRADOR_ASAAS`); prestar suporte de 2º nível; avisar alterações relevantes.

---

## Cláusula 6 — Proteção de Dados Pessoais (LGPD)
6.1. O **Integrador é o único controlador** dos Dados do Consumidor. Nos termos da Cláusula 1 do **Anexo DPA (`ANEXO_OPERADOR_DADOS`)**, a GESTORA atua como **suboperadora vinculada por autorização expressa do Controlador (Integrador)**, acessando CPF/CNPJ e geolocalização via aplicativo exclusivamente para suporte, acompanhamento da Carteira e conferência da Apuração.
6.2. Vedado uso próprio, marketing, venda cruzada ou captação direta. Leituras sensíveis são registradas em `AuditLog`; `COORDENADOR` não possui `conta:read` no RBAC atual.
6.3. **Incidentes:** comunicação à KHROMA em **24h–48h** da ciência para viabilizar aviso ao Integrador controlador e cumprimento do **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis).
6.4. Dados de login/auditoria da própria GESTORA e de seus Coordenadores têm a KHROMA como controladora (Política de Privacidade).

---

## Cláusula 7 — Confidencialidade, PI, Rescisão e Foro
7.1. Sigilo por **[● 3]** anos pós-término; uso limitado da marca KHROMA.
7.2. Justa causa imediata (violação de dados, aliciamento, fraude, acesso indevido) ou cura em **[● 15]** dias. Rescisão imotivada com aviso de **[● 30/60]** dias; indenização eventual conforme natureza jurídica definida na Cl. 2.2 `⚖`.
7.3. Regresso integral por danos de dados atribuíveis à GESTORA (**sem teto** em dolo, fraude, violação de sigilo ou incidente grave de dados).
7.4. Anticorrupção (Lei nº 12.846/2013); prova eletrônica com `commercialSnapshot` e `proofHmac` (Lei nº 14.063/2020 `⚖`).
7.5. Lei brasileira; **mediação prévia**; frustrada, foro da comarca de **Curitiba/PR**.

---

## Anexos
- **Anexo I:** Condições comerciais e percentuais (`commercialSnapshot`).
- **Anexo II:** Regras de apuração (`PREVISTO → PAGO → CONCILIADO`).
- **Anexo III:** `ANEXO_OPERADOR_DADOS`.
- **Anexo IV:** Termos Gerais e Anexo A (`TERMOS_ANEXO_GESTOR`).
- **Anexo V:** Lista inicial de Integradores da Carteira.
