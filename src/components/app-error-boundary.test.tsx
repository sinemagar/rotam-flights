import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppErrorBoundary } from './app-error-boundary';

describe('AppErrorBoundary', () => {
  it('shows a neutral message, hides the error text and offers a retry', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const retry = jest.fn().mockResolvedValue(undefined);

    await render(
      <AppErrorBoundary error={new Error('secret internal detail at db.ts:42')} retry={retry} />,
    );

    expect(screen.getByText('Beklenmeyen bir hata oluştu')).toBeOnTheScreen();
    expect(screen.queryByText(/secret internal detail/)).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));

    expect(retry).toHaveBeenCalledTimes(1);
    consoleError.mockRestore();
  });
});
