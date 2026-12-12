import { configureApiClient, type ApiClientConfig } from '@repzin/api';

export function configureTestApiClient(overrides?: Partial<ApiClientConfig>): void {
  configureApiClient({
    origin: '',
    getAccessToken: async () => 'test-token',
    refreshAccessToken: async () => null,
    onSessionExpired: () => {},
    ...overrides,
  });
}
