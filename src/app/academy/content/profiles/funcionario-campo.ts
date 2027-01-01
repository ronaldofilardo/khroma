import type { AcademySection } from '../types';

export const FUNCIONARIO_CAMPO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'geolocalizacao',
    title: 'Check-in de localização em campo (GPS e QR)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Dentro da ficha do cliente (/painel/consumidores/[accountId]), você faz o check-in presencial de cada aparelho instalado.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Abra a barra "Geolocalização" no cliente', description: 'Clique em "Registrar localização" na 1ª vez ou em "Validar localização" para conferência.' },
          { title: 'Informe Local, Subdivisão e Ponto', description: 'Ex.: Condomínio, Bloco A (opcional) e Portaria Principal.' },
          { title: 'Capture o GPS do celular', description: 'Toque em "Capturar GPS do dispositivo". Em subsolo, marque "Ambiente interno (subsolo/galpão — exige QR com GPS fraco)".' },
          { title: 'Leia o QR Code ou digite o S/N', description: 'Sem sinal GPS, marque "Sem sinal GPS (exige justificativa e QR/Série)" e preencha "Justificativa".' },
          { title: 'Finalize o aparelho', description: 'Toque em "Registrar GPS do equipamento" ou "Confirmar validação".' },
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Sem internet no local?',
        text: 'O check-in fica salvo na fila do aparelho. Quando a internet voltar, abra o cliente e clique em "Sincronizar agora". NÃO clique em "Sair" nem deixe a sessão expirar (30 min parado / 8 h máx.) antes de sincronizar.',
      },
    ],
  },
];
