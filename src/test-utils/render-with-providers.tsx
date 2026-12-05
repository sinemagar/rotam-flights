import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { createQueryClient } from '@/api/query-client';

const activeClients: QueryClient[] = [];

afterEach(() => {
  // Drops cached queries and their garbage-collection timers between tests.
  activeClients.splice(0).forEach((client) => client.clear());
});

type RenderOptions = {
  /** Reuse the client of an earlier render, to share its cache like two screens of one app do. */
  queryClient?: QueryClient;
};

/** Renders with the same query client configuration the app uses, isolated per test. */
export async function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const queryClient = options.queryClient ?? createQueryClient();
  activeClients.push(queryClient);

  const view = await render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
  return { ...view, queryClient };
}
