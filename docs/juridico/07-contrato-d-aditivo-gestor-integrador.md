# Contrato (d) — Aditivo de Adesão à Carteira (Gestor ↔ Integrador)

> **MINUTA DE TRABALHO — `PENDENTE_VALIDACAO_JURIDICA`.** Versão 1.2 · Atualizada em 24/12/2026 para revisão por advogado inscrito na OAB. Não constitui parecer jurídico. Preencher `[●]` e validar itens `⚖` antes de `VIGENTE`.

**Formato:** **Aditivo de Adesão à Carteira vinculado ao Contrato-Mãe (c) (`CONTRATO_INTEGRADOR`)**, exigido **somente** quando `Organization.managerId !== null`. Em caso de conflito, prevalece o **Contrato-Mãe (c)**.

---

## Cláusula 1 — Partes e Objeto
1.1. **INTEGRADORA (aderente):** **[● razão social]**, CNPJ nº **[●]**, signatária do **Contrato-Mãe (c)**.
1.2. **GESTORA DA CARTEIRA (vinculada pelo Contrato (b)):** **[● razão social]**, CNPJ nº **[●]**, identificada em `Organization.managerId`.
1.3. Formaliza o acompanhamento comercial, suporte operacional, treinamentos e intermediação da Carteira junto à KHROMA. A GESTORA **não vende diretamente ao cliente final**, **não fixa preço de revenda**, **não recebe valores pela INTEGRADORA** e **não tem acesso a `Charge.totalAmount` nem aos valores cobrados pela INTEGRADORA no canal `INTEGRADOR_ASAAS`** (visualiza apenas saúde financeira agregada).

---

## Cláusula 2 — Independência e Remuneração
Sem vínculo empregatício, sociedade ou subordinação entre GESTORA e INTEGRADORA; cada uma responde por sua própria equipe (`COORDENADOR`es / `FUNCIONARIO`s). A remuneração da GESTORA vem exclusivamente da KHROMA (Contrato (b)), salvo instrumento apartado `⚖`.

---

## Cláusula 3 — Autorização Expressa LGPD (Suboperador Vinculado)
3.1. Como **única controladora** dos Dados do Consumidor, a INTEGRADORA **autoriza expressamente** que a GESTORA atue como **suboperadora vinculada por autorização expressa do Controlador**, acessando CPF/CNPJ (cifrado em `document_encrypted`) e geolocalização (`ContractItem`; `location_checkins` não duplica coordenadas) pelo aplicativo exclusivamente para: (i) suporte à INTEGRADORA; (ii) acompanhamento da Carteira; (iii) conferência da Apuração com base na **tabela e licenças KHROMA** (sem acesso aos valores finais cobrados pela INTEGRADORA em `INTEGRADOR_ASAAS`).
3.2. `COORDENADOR` atualmente **não possui `conta:read`** no RBAC do servidor.
3.3. A GESTORA obriga-se (Contrato (b) e DPA) a: usar os dados apenas nas finalidades acima; não fazer marketing nem captação direta; sujeitar-se ao `AuditLog`; notificar incidentes à KHROMA e à INTEGRADORA em **24h–48h** da ciência (para avaliação do **prazo regulatório aplicável pela ANPD**, Res. CD/ANPD nº 15/2024, regra geral 3 dias úteis); e encerrar o acesso imediatamente na saída ou troca de Gestor.
3.4. Dados de login/auditoria da própria INTEGRADORA e equipe têm a KHROMA como controladora.

---

## Cláusula 4 — Não Aliciamento, Confidencialidade e Responsabilidade
4.1. Sigilo bilateral por **[● 3]** anos pós-saída da Carteira; vedado à GESTORA aliciar clientes ou funcionários da INTEGRADORA (`⚖` validar proporcionalidade temporal).
4.2. Regresso integral por vazamento ou uso indevido atribuível à GESTORA (**sem teto** em dolo, fraude, violação de sigilo ou incidente grave de dados).

---

## Cláusula 5 — Vigência, Troca de Gestor e Foro
5.1. Vige enquanto houver vínculo à Carteira (`managerId`) e vigência do Contrato (c). Na saída ou troca de Gestor, o acesso anterior encerra imediatamente e o histórico permanece íntegro na Plataforma.
5.2. Prova eletrônica (`contentSha256`, `proofHmac`, IP, `user agent`, UTC — Lei nº 14.063/2020 `⚖`).
5.3. Lei brasileira; **mediação prévia**; frustrada, foro da comarca de **Curitiba/PR**.

---

## Documentos Integrantes
Contrato-Mãe (c) (prevalente) · `ANEXO_OPERADOR_DADOS` (DPA) · Anexos A e C dos Termos de Uso.
