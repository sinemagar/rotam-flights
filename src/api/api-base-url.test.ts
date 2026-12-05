import { resolveApiBaseUrl } from './api-base-url';

describe('resolveApiBaseUrl', () => {
  it('prefers the explicit environment URL and trims a trailing slash', () => {
    expect(
      resolveApiBaseUrl({
        envUrl: 'http://192.168.1.50:5000/',
        devServerHost: '192.168.1.20:8081',
        platform: 'ios',
      }),
    ).toBe('http://192.168.1.50:5000');
  });

  it('targets the machine that runs the dev server, on the mock service port', () => {
    expect(
      resolveApiBaseUrl({ envUrl: undefined, devServerHost: '192.168.1.20:8081', platform: 'ios' }),
    ).toBe('http://192.168.1.20:4000');
  });

  it('falls back to the contract defaults per platform', () => {
    expect(
      resolveApiBaseUrl({ envUrl: undefined, devServerHost: undefined, platform: 'ios' }),
    ).toBe('http://localhost:4000');
    expect(
      resolveApiBaseUrl({ envUrl: undefined, devServerHost: undefined, platform: 'android' }),
    ).toBe('http://10.0.2.2:4000');
  });
});
