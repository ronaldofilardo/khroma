export type GeolocationReading = {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number;
  readonly capturedAt: string;
};

export const INSECURE_CONTEXT_ERROR = 'Geolocalização requer conexão segura (HTTPS).';

export function selectBetterReading(
  current: GeolocationReading | null,
  candidate: GeolocationReading,
): GeolocationReading {
  if (current === null) return candidate;
  return candidate.accuracyMeters < current.accuracyMeters ? candidate : current;
}

export function formatGeolocationError(code: number): string {
  if (code === 1) return 'Permissão de localização negada pelo dispositivo.';
  if (code === 2) return 'Posição indisponível. Tente em área aberta.';
  if (code === 3) return 'Tempo esgotado ao buscar sinal GPS.';
  return 'Falha ao obter localização do dispositivo.';
}

export function shouldFallbackToCoarse(code: number): boolean {
  return code === 2 || code === 3;
}

export function toGeolocationReading(position: GeolocationPosition): GeolocationReading {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: position.coords.accuracy,
    capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
  };
}
