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
          { term: 'Subsolo, garagem ou galpão', definition: 'Marque "Ambiente interno (subsolo/galpão — exige QR com GPS fraco)" e leia o QR Code do aparelho.' },
          { term: 'Celular sem sinal de GPS', definition: 'Marque "Sem sinal GPS (exige justificativa e QR/Série)" e explique o motivo no campo "Justificativa".' },
          { term: 'Sem internet no local', definition: 'O painel salva no aparelho. Quando a internet voltar, abra o cliente e clique em "Sincronizar agora".' },
          { term: 'Liberação automática', definition: 'Se o boleto já estava pago ("AGUARDANDO LOCALIZAÇÃO"), o GPS válido ativa a licença sozinho.' },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Cuidado para não perder o check-in offline',
        text: 'Se houver check-in salvo sem internet, NÃO clique em "Sair" nem deixe a sessão expirar (30 min parado / 8 h máx.) antes de clicar em "Sincronizar agora".',
      },
    ],
  },
];
