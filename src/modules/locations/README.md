# Módulo `locations` (Peanut)

Estrutura de locais/unidades, política de geolocalização, check-in operacional e leitura para visualização em mapa (Leaflet + supercluster).

## Entrypoints principais (`src/modules/locations/server/`)

- **Estrutura e repositório:** `location-structure-service.ts`, `location-repository.ts`, `location-panel-read.ts`, `location-archive-service.ts`, `location-reset-service.ts`
- **Geolocalização e check-in:** `geolocation-policy-service.ts`, `geolocation-policy-read.ts`, `location-checkin-service.ts`, `location-checkin-resolve.ts`, `location-checkin-persist.ts`, `location-checkin-activation-hook.ts`
- **Notificações:** `location-notification-hooks.ts`

## Invariantes e cuidados

- Exclusão de local usa arquivamento lógico (`location-archive-service.ts`), preservando histórico de check-ins e vínculos.
- Check-ins respeitam a política de geolocalização configurada em `geolocation-policy-service.ts`.
- Permissões específicas de localização são validadas pelo kernel (`src/server/location-rbac.test.ts`).

## Efeitos colaterais

- Check-ins podem disparar hooks de ativação (`location-checkin-activation-hook.ts`) e notificações (`location-notification-hooks.ts`).

## Referências

- [`docs/ONBOARDING.md`](../../../docs/ONBOARDING.md) · [`docs/ESQUEMA_BANCO.md`](../../../docs/ESQUEMA_BANCO.md)
