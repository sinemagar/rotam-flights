import { render, screen } from '@testing-library/react-native';

import { FavoritesScreen } from '.';

// Smoke test for the Jest + Testing Library pipeline; replaced by behavior tests
// once the favorites feature is implemented.
test('renders the favorites screen', async () => {
  await render(<FavoritesScreen />);

  expect(screen.getByText('Favoriler')).toBeOnTheScreen();
});
