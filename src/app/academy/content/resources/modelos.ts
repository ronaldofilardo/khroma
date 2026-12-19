import type { AcademyPage } from '../types';

export const MODELOS_PAGE: AcademyPage = {
  slug: 'modelos',
  kind: 'resource',
  title: 'Modelos de mensagem',
  description: 'Textos prontos para atendimento — copie e adapte à sua realidade.',
  icon: 'file-text',
  sections: [
    {
      id: 'pagamentos',
      title: 'Pagamentos & fechamento',
      blocks: [
        {
          type: 'copy',
          label: 'Confirmação de pagamento informado',
          text: 'Olá, {nome}! Confirmamos a recepção do pagamento referente a {competência}. O status já foi atualizado no sistema e o próximo fechamento seguirá normalmente. Qualquer dúvida, é só responder esta mensagem.',
        },
        {
          type: 'copy',
          label: 'Lembrete de vencimento do fechamento',
          text: 'Olá, {nome}! O fechamento de {competência} vence em {data}. O boleto está disponível na aba Financeiro > A Pagar à Khroma. Após o pagamento, registre o informe para liberarmos a quitação.',
        },
        {
          type: 'copy',
          label: 'Contestação recebida (pendente de análise)',
          text: 'Olá, {nome}! Recebemos sua contestação sobre o item {item} do fechamento de {competência}. O valor está congelado até a análise — em até {prazo} retornamos com a decisão. Nenhuma cobrança extra será emitida enquanto isso.',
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
          text: 'Olá, {nome}! Aqui é {responsável} da {região}. Recebi seu contato e vou te atender pessoalmente. Pode me contar o que você precisa? Respondo por aqui mesmo.',
        },
        {
          type: 'copy',
          label: 'Encaminhamento para outro integrador',
          text: 'Olá, {nome}! Para te atender da melhor forma, vou passar seu contato para {integrador}, responsável pela sua região. Ele entrará em contato em breve — obrigado pela compreensão!',
        },
      ],
    },
    {
      id: 'equipamentos',
      title: 'Equipamentos & ativação',
      blocks: [
        {
          type: 'copy',
          label: 'Solicitação de número de série',
          text: 'Olá, {nome}! Para concluir a ativação do seu equipamento, precisamos do número de série (S/N) impresso na etiqueta do aparelho. Pode nos enviar uma foto da etiqueta? Assim que recebermos, ativamos sua licença.',
        },
        {
          type: 'copy',
          label: 'Confirmação de ativação',
          text: 'Olá, {nome}! Tudo certo: sua licença foi ativada e o equipamento já está liberado. O boleto de ativação segue o vencimento combinado ({data}). Guarde este canal para qualquer suporte futuro.',
        },
      ],
    },
    {
      id: 'aviso',
      title: 'Avisos & cobrança',
      blocks: [
        {
          type: 'copy',
          label: 'Aviso de inadimplência',
          text: 'Olá, {nome}! Identificamos o vencimento de {valor} referente a {competência}, com vencimento em {data}. Para manter o serviço ativo e evitar o corte, regularize por {forma_de_pagamento}. Em caso de dificuldade, responda este contato para avaliarmos as opções.',
        },
        {
          type: 'callout',
          tone: 'accent',
          title: 'Como usar',
          text: 'Substitua {variáveis} pelos dados reais, revise o tom (o do KHROMA é direto e cordial) e confirme os valores no sistema antes de enviar.',
        },
      ],
    },
  ],
};
