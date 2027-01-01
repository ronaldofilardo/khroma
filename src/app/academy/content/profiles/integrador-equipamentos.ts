import type { AcademySection } from '../types';

export const INTEGRADOR_EQUIPAMENTOS_SECTIONS: readonly AcademySection[] = [
  {
    id: 'equipamentos',
    title: 'Meus equipamentos, kits e retiradas (/painel/equipamentos)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A tela tem 2 abas: "Visão Consolidada" (padrão) e "Estoque & Pedidos".',
        ],
      },
      {
        type: 'defgrid',
        title: 'Abas de equipamentos',
        items: [
          {
            term: 'Visão Consolidada',
            definition:
              'KPIs (Em mãos, Em trânsito, Solicitado, Instalados, Serviços ativos), busca por código/nome, opção "Ocultar zerados", botão "Atualizar" e tabelas consolidadas de equipamentos e serviços.',
          },
          {
            term: 'Estoque & Pedidos',
            definition:
              'Rastreio por número de série, pedidos abertos, cargas em trânsito, conferência de kits recebidos e retiradas de comodato. Botões: "+ Solicitar Equipamentos / Kit", "Confirmar Recebimentos" e "Atualizar".',
          },
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra a conferência do kit recebido', description: 'Quando chegar um kit pronto, confira os seriais das câmeras na etiqueta física.' },
          { title: 'Marque as câmeras conferidas', description: 'Marque uma por uma ou use o botão "Marcar todas".' },
          { title: 'Conclua o recebimento', description: 'Clique em "Concluir Conferência & Consignar". O equipamento entra no seu estoque.' },
          { title: 'Vá direto para o cliente', description: 'Na tela seguinte, clique em "Vincular Kit em <Cliente> →" para continuar.' },
        ],
      },
      {
        type: 'defgrid',
        title: 'Retiradas de comodato e RMA (prazo de 30 dias)',
        items: [
          { term: 'Iniciar retirada', definition: 'No bloco "Retiradas de comodato (janela de 30 dias)", escolha o aparelho e clique em "Iniciar retirada".' },
          { term: 'Registrar devolução', definition: 'Se o aparelho voltou para o estoque, clique em "Registrar devolução".' },
          { term: 'Reinstalar', definition: 'Se for levar para outro cliente dentro de 30 dias, use "Reinstalar" para evitar multa de 20%.' },
          { term: 'Hardware com defeito (RMA)', definition: 'A devolução de equipamento com defeito (RMA_DEFEITO) fica liberada para coleta direta pelo suporte, mesmo quando distribuído por um Gestor Distribuidor.' },
        ],
      },
    ],
  },
];
