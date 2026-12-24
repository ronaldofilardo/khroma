# Contrato (e) — Integrador ↔ Cliente — Minuta Empresarial (`CONTRATO_CONSUMIDOR_EMPRESARIAL`)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

**Aplicação:** Contas B2B **`EMPRESA`** e **`INDUSTRIA`** (`ConsumerAccountKind`). `⚖` **Condomínios estritamente empresariais/corporativos** poderão usar esta minuta após avaliação caso a caso pelo jurídico quanto à eventual caracterização de vulnerabilidade (CDC).

---

## Cláusula 1 — Partes e Cadeia Tecnológica
**CONTRATADA (INTEGRADORA):** **[● razão social]**, CNPJ nº **[●]**, endereço **[●]**, e-mail oficial **[●]**.
**CONTRATANTE (CLIENTE EMPRESARIAL):** **[● razão social]**, CNPJ nº **[●]**, endereço **[●]**, representante **[●]**, e-mail oficial **[●]**.
**Cadeia:** **KHROMA CRM** (operadora), **BE SMART LTDA (Omni Sistemas)** (suboperadora técnica do software), fornecedores do Anexo I e **Asaas** (quando canal Asaas).

---

## Cláusula 2 — Objeto, Prazo e Renovação Automática (B2B)
2.1. Prestação de serviços **[● descrição]**, **[● quantidade]** **Direito(s) de Uso** (1:1 por pessoa física), instalação e **comodato gratuito acessório** dos equipamentos do **Anexo I**.
2.2. **Prazo:** **[● 12 / 24 / 36 / 48]** meses (`contract_term_months`), renovável automaticamente por igual período salvo denúncia escrita com aviso prévio de **[● 30/60]** dias.

---

## Cláusula 3 — Preço, Taxa Asaas, Reajuste e Mora
3.1. **Valor mensal dos serviços e licenciamento:** **R$ [●]**, vencimento dia **[● `dueDay`]**, via **`[● OWN ou ASAAS]`**. *(Equipamentos cedidos em comodato gratuito acessório — Cl. 4 e alerta `⚖`.)*
3.2. **Taxa Asaas:** fixa de **R$ [●]** por transação liquidada no canal Asaas, paga pela CONTRATANTE (D-12, sem split oculto).
3.3. **Pró-rata e reajuste:** primeiro ciclo proporcional; reajuste anual pelo **IPCA (IBGE)** com aviso de **30 dias** (Lei nº 10.192/2001).
3.4. **Mora:** multa de **2%** + juros legais (CC art. 406, Lei nº 14.905/2024) e correção pelo IPCA *(sem bis in idem; alternativa 1% a.m. + IPCA quando pactuado `⚖`)*.

---

## Cláusula 4 — Comodato de Equipamentos
4.1. Equipamentos permanecem de propriedade da CONTRATADA ou fornecedores em **comodato gratuito acessório (CC art. 579)**.
4.2. `⚖` **Alerta crítico (jurídico e tributário):** alinhar o sistema (`ComodatoCharge` / `price24/36/48` e multa de 20% em `ComodatoWithdrawal`) antes de `VIGENTE`, para evitar reclassificação tributária para locação.
4.3. Guarda, conservação e devolução/retirada em até **[● 15]** dias úteis (**Anexo V**); mau uso ou extravio geram indenização pelo valor de reposição do Anexo I.

---

## Cláusula 5 — Rescisão Antecipada e Suspensão (*Fail-Safe*)
5.1. Rescisão imotivada antecipada: multa compensatória proporcional de **[● %]** sobre parcelas vincendas (ou conforme Anexo I), além da devolução dos equipamentos.
5.2. Suspensão por inadimplência após notificação prévia com prazo de **[●]** dias.
5.3. **Contingência de segurança física (*fail-safe*):** em controle de acesso industrial/corporativo, a suspensão seguirá **procedimento documentado (*fail-safe*)**, sem obstruir rotas de fuga, saídas de emergência ou segurança do trabalho.

---

## Cláusula 6 — Proteção de Dados Pessoais (LGPD)
6.1. A **CONTRATADA** atua como controladora dos dados cadastrais/representantes e de pessoas com Direito de Uso (`⚖` confirmar se passa a operadora quando a CONTRATANTE determinar finalidades sobre colaboradores/visitantes).
6.2. Cadeia: **KHROMA CRM** (operadora), **BE SMART LTDA / Omni Sistemas** (suboperadora técnica), **Gestor da Carteira** (**suboperador vinculado por autorização expressa do Controlador**, sem acesso aos valores cobrados em `INTEGRADOR_ASAAS`) e **Asaas** (**controlador independente** no canal `ASAAS` KHROMA ou **operador de pagamento da CONTRATADA** no canal `INTEGRADOR_ASAAS`, com envio de `nome`, `CPF/CNPJ`, `e-mail` e `telefone` em nome da CONTRATADA). Os dados de CPF/CNPJ do cliente e do responsável legal PJ são armazenados exclusivamente cifrados (`document_encrypted`/`responsible_cpf_encrypted`, colunas plaintext removidas em `74889ab`).
6.3. Dados vedados no CRM: imagem, vídeo, áudio, biometria e saúde (inclusive em campos livres/anexos).
6.4. Direitos em até **15 dias** via **[● e-mail DPO da Integradora]**. Incidentes: **24h–48h** (operador → controlador) e **prazo regulatório aplicável pela ANPD** (Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis). Retenção segregada: logs técnicos 12 meses; registros contratuais/fiscais vigência + 5 anos; eliminação pós-término em até 30 dias (backups até 90 dias).

---

## Cláusula 7 — Responsabilidade, Ressalvas e Foro
7.1. Salvo as ressalvas abaixo, eventual limitação de responsabilidade fica limitada aos últimos **[● 12]** meses pagos, excluídos lucros cessantes indiretos.
7.2. **Exclusão de teto:** **dolo, fraude, violação de sigilo e incidentes graves de dados pessoais não ficam sujeitos a teto indenizatório.**
7.3. Sigilo por **[● 3]** anos pós-término; anticorrupção (Lei nº 12.846/2013); prova eletrônica (Lei nº 14.063/2020 `⚖`).
7.4. Lei brasileira; **mediação prévia**; frustrada, foro da comarca de **Curitiba/PR** `⚖`.

---

## Anexos
- **Anexo I:** Produtos, equipamentos em comodato, Direitos de Uso, SLA e garantias.
- **Anexo II:** Tabela de preços, taxa Asaas, pró-rata e IPCA.
- **Anexo III:** Termo curto `TERMO_DIREITO_USO`.
- **Anexo IV:** Aviso de Privacidade detalhado.
- **Anexo V:** Termo de Entrega, Instalação e Devolução em Comodato.


---

## Cláusula Adicional — Geolocalização Multi-Local, Confidencialidade e Imagens
1. **Modelo de localização:** em condomínios, estacionamentos, empresas e plantas complexas, a localização do equipamento é registrada em duas camadas: (i) âncora geográfica do **Local de Instalação** (coordenadas e raio configurável); e (ii) camada lógica opcional (subdivisões como torre, bloco, andar, subsolo e ponto específico), vinculada à prova de presença do equipamento (QR Code local, número de série ou lista em lote quando aplicável).
2. **Ativação condicionada ao check-in:** a ativação operacional depende da confirmação de pagamento pelo `SUPORTE` e do check-in de instalação válido (SLA operacional de referência de 48 horas, ressalvada exceção justificada registrada pelo `SUPORTE`). Equipamentos móveis não integram este modelo de posição fixa.
3. **Confidencialidade da planta de câmeras:** a localização detalhada de andares, setores e pontos internos revela a cobertura e possíveis pontos cegos da segurança física do Cliente, sendo protegida como informação confidencial (acesso restrito à Integradora, técnicos autorizados e `SUPORTE`; o `GESTOR` visualiza somente a camada `Local`).
4. **Responsabilidade sobre imagens:** a Plataforma CRM não processa, armazena nem transmite imagens, vídeos ou fluxos captados pelas câmeras. O Cliente (condomínio/empresa) responde pela licitude da captação e do tratamento de imagens de moradores, visitantes, funcionários e terceiros, em conjunto com a Integradora quando houver serviço de gravação/monitoramento contratado.
5. **Retenção e mapas:** os dados de localização permanecem enquanto houver equipamento ativo no local e são limpos em retirada, troca de S/N ou RMA. O clique no link de mapa externo pela equipe autorizada envia as coordenadas do Local ao Google Maps.
