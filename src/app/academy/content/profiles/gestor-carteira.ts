import type { AcademySection } from '../types';

export const GESTOR_CARTEIRA_SECTIONS: readonly AcademySection[] = [
  {
    id: 'visao-geral',
    title: 'Visão geral — minha carteira regional (/painel)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'No primeiro acesso, aceite os termos vigentes na tela "Aceite os termos para continuar".',
          'A home "Minha Carteira Regional" mostra a saúde operacional e a adimplência dos integradores com quantidades, status e prazos — sem valores monetários cobrados dos clientes finais.',
          'No topo do painel ficam a faixa recolhível "Entenda o fluxo completo" (com alternador para consultar o "Fluxo do integrador" e mapa interativo), o sino da Central de Notificações (/painel/notificacoes) e o botão "Reportar erro" (envia descrição e rota sem imagem, gerando protocolo para o suporte).',
        ],
      },
      {
        type: 'defgrid',
        title: 'Notificações proativas da carteira',
        items: [
          {
            term: '1ª licença',
            definition: 'Aviso de solicitação de boleto e pagamento informado por integrador, abrindo a aba Financeiro B2B.',
          },
          {
            term: 'Comodato',
            definition: 'Aviso de pagamento de parcela informado e início de retirada de comodato na carteira.',
          },
          {
            term: 'Equipamento / RMA',
            definition: 'Aviso de abertura de RMA de equipamento substituído em kit na carteira, abrindo /painel/distribuicao.',
          },
          {
            term: 'SLA de localização',
            definition: 'Alerta de equipamentos aguardando localização além do SLA (padrão 48h), agrupados por integrador.',
          },
        ],
      },
      {
        type: 'checklist',
        title: 'Ao iniciar o dia',
        items: [
          'Confira o sino de notificações (Pendências que exigem ação e Avisos proativos).',
          'Revise a tabela de saúde dos integradores e alertas de atenção.',
          'Verifique novos contatos em "Leads da Região".',
          'Atenção à sessão: logout automático após 30 min de inatividade ou 8 h de uso contínuo.',
        ],
      },
    ],
  },
];
