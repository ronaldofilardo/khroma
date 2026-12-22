import type { AcademySection } from '../types';

export const INTEGRADOR_CAMPO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'geolocalizacao',
    title: 'Localização no cliente (check-in com GPS)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'GPS é a localização pelo celular. Ela confirma onde cada aparelho ficou instalado.',
          'Abra o cliente e encontre a barra "Geolocalização". Cada aparelho é registrado um por vez.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Toque em "Registrar localização"', description: 'Na primeira vez, use registrar. Para só conferir depois, use "Validar localização".' },
          { title: 'Preencha onde o aparelho está', description: 'Informe "Local", "Subdivisão" (opcional: torre, bloco, andar) e "Ponto" (ex.: Portaria Principal).' },
          { title: 'Capture o GPS do celular', description: 'Toque em "Capturar GPS do dispositivo" e aguarde as coordenadas aparecerem.' },
          { title: 'Identifique o aparelho', description: 'Leia o QR Code da etiqueta ou digite o S/N (número de série) manualmente.' },
          { title: 'Finalize o registro', description: 'Toque em "Registrar GPS do equipamento". Na conferência, toque em "Confirmar validação".' },
        ],
      },
      {
        type: 'defgrid',
        title: 'Subsolo, sem sinal GPS ou sem internet',
        items: [
          {
            term: 'Subsolo, garagem ou galpão',
            definition: 'Marque "Ambiente interno (subsolo/galpão — exige QR com GPS fraco)" e leia o QR Code do aparelho.',
          },
          {
            term: 'Celular sem sinal de GPS',
            definition: 'Marque "Sem sinal GPS (exige justificativa e QR/Série)" e explique o motivo no campo "Justificativa".',
          },
          {
            term: 'Sem internet no local',
            definition: 'O painel salva no aparelho. Quando a internet voltar, abra o cliente e clique em "Sincronizar agora".',
          },
          {
            term: 'Liberação automática',
            definition: 'Se o boleto já estava pago ("AGUARDANDO LOCALIZAÇÃO"), o GPS válido ativa a licença sozinho.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Cuidado para não perder o check-in offline',
        text: 'Se houver check-in salvo sem internet, NÃO clique em "Sair" antes de clicar em "Sincronizar agora". Sair da conta apaga a fila salva no aparelho.',
      },
    ],
  },
  {
    id: 'equipamentos',
    title: 'Meus equipamentos, kits e retiradas (/painel/equipamentos)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Aqui você acompanha cada aparelho pelo S/N (número de série na etiqueta): pedidos abertos, cargas em trânsito, estoque em mãos e instalados.',
          'Use os botões "+ Solicitar Equipamentos / Kit", "Confirmar Recebimentos" e "Atualizar".',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra a conferência do kit recebido', description: 'Quando chegar um kit pronto, confira os seriais das câmeras na etiqueta física.' },
          { title: 'Marque as câmeras conferidas', description: 'Você pode marcar uma por uma ou usar o botão "Marcar todas".' },
          { title: 'Conclua o recebimento', description: 'Clique em "Concluir Conferência & Consignar". O equipamento entra no seu estoque.' },
          { title: 'Vá direto para o cliente', description: 'Na tela seguinte, clique em "Vincular Kit em <Cliente> →" para continuar.' },
        ],
      },
      {
        type: 'defgrid',
        title: 'Retiradas de comodato (prazo de 30 dias)',
        items: [
          { term: 'Iniciar retirada', definition: 'No bloco "Retiradas de comodato (janela de 30 dias)", escolha o aparelho e clique em "Iniciar retirada".' },
          { term: 'Registrar devolução', definition: 'Se o aparelho voltou para o estoque, clique em "Registrar devolução".' },
          { term: 'Reinstalar', definition: 'Se for levar para outro cliente dentro de 30 dias, use "Reinstalar" para evitar multa de 20%.' },
        ],
      },
    ],
  },
];
