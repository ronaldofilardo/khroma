import type { AcademyPage } from '../types';

export const MODELOS_PAGE: AcademyPage = {
  slug: 'modelos',
  kind: 'resource',
  title: 'Modelos de mensagem',
  description: 'Textos prontos para atendimento e WhatsApp — copie e adapte.',
  icon: 'file-text',
  sections: [
    {
      id: 'pagamentos',
      title: 'Pagamentos & fechamento',
      blocks: [
        {
          type: 'copy',
          label: 'Envio de link de cobrança Asaas no WhatsApp',
          text: 'Olá, {nome}! Segue o link da sua parcela referente a {competência}: {link}. Você pode pagar por Pix, boleto ou cartão direto na página. Qualquer dúvida, estou por aqui!',
        },
        {
          type: 'copy',
          label: 'Confirmação de pagamento informado',
          text: 'Olá, {nome}! Confirmamos o recebimento do pagamento referente a {competência}. O status já foi atualizado no sistema. Qualquer dúvida, é só responder esta mensagem.',
        },
        {
          type: 'copy',
          label: 'Lembrete de vencimento do fechamento',
          text: 'Olá, {nome}! O fechamento de {competência} vence em {data}. O boleto está em Financeiro > A Pagar à Khroma. Após pagar, informe o pagamento no sistema.',
        },
        {
          type: 'copy',
          label: 'Contestação recebida (em análise)',
          text: 'Olá, {nome}! Recebemos sua contestação sobre o item {item} de {competência}. O valor fica congelado até a análise — em até {prazo} retornamos com a decisão.',
        },
      ],
    },
    {
      id: 'leads',
      title: 'Leads & atendimento',
      blocks: [
        {
          type: 'copy',
          label: 'Primeiro contato com lead atribuído',
          text: 'Olá, {nome}! Aqui é {responsável} da {região}. Recebi seu contato e vou te atender pessoalmente. Como posso ajudar?',
        },
        {
          type: 'copy',
          label: 'Encaminhamento para outro integrador',
          text: 'Olá, {nome}! Vou passar seu contato para {integrador}, responsável pela sua região. Ele falará com você em breve!',
        },
      ],
    },
    {
      id: 'equipamentos',
      title: 'Equipamentos, visita e ativação',
      blocks: [
        {
          type: 'copy',
          label: 'Aviso de visita técnica e check-in de localização',
          text: 'Olá, {nome}! Nossa equipe irá ao local em {data} às {hora} para instalar e registrar a localização (GPS e etiqueta) do seu equipamento. Pode confirmar o acesso ao local?',
        },
        {
          type: 'copy',
          label: 'Solicitação de número de série (S/N)',
          text: 'Olá, {nome}! Para concluir a ativação, precisamos do número de série (S/N) na etiqueta do aparelho. Pode enviar uma foto nítida da etiqueta?',
        },
        {
          type: 'copy',
          label: 'Confirmação de ativação',
          text: 'Olá, {nome}! Tudo certo: sua licença foi ativada e o equipamento já está liberado. Guarde este contato se precisar de ajuda.',
        },
      ],
    },
    {
      id: 'aviso',
      title: 'Avisos & cobrança',
      blocks: [
        {
          type: 'copy',
          label: 'Aviso de atraso',
          text: 'Olá, {nome}! Identificamos em aberto o valor de {valor} de {competência}, vencido em {data}. Para manter o serviço ativo, regularize por {forma_de_pagamento}. Se precisar, responda aqui.',
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Como usar',
          text: 'Troque os textos entre {chaves} pelos dados reais e confira os valores antes de enviar.',
        },
      ],
    },
  ],
};
