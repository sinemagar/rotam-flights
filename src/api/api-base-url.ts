const MOCK_SERVICE_PORT = 4000;

type ResolveApiBaseUrlInput = {
  /** `EXPO_PUBLIC_API_URL`, when the developer wants to point at a specific host. */
  envUrl: string | undefined;
  /** Host of the Expo dev server, e.g. `192.168.1.20:8081`. */
  devServerHost: string | undefined;
  platform: string;
};

/**
 * Decides where the mock service lives.
 *
 * 1. An explicit `EXPO_PUBLIC_API_URL` always wins.
 * 2. Otherwise reuse the machine that serves the JS bundle: the mock service runs
 *    on the same computer, and that address is reachable from the iOS simulator,
 *    the Android emulator and a physical device alike.
 * 3. Fall back to the per-platform defaults from the service contract.
 */
export function resolveApiBaseUrl({
  envUrl,
  devServerHost,
  platform,
}: ResolveApiBaseUrlInput): string {
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  const hostname = devServerHost?.split(':')[0];
  if (hostname) {
    return `http://${hostname}:${MOCK_SERVICE_PORT}`;
  }

  return platform === 'android'
    ? `http://10.0.2.2:${MOCK_SERVICE_PORT}`
    : `http://localhost:${MOCK_SERVICE_PORT}`;
}
