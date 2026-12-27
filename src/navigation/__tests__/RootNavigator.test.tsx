import { fireEvent, render, screen } from '@testing-library/react-native';
import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

import App from '../../../App';

// Test ortamında yerel güvenli alan ölçümü olmadığı için kütüphanenin kendi taklidi kullanılır.
jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

it('her iki sekmeden de ilan detayına geçer', async () => {
  await render(<App />);

  await fireEvent.press(await screen.findByText('Örnek ilanı aç'));
  expect(await screen.findByText('İlan no: 1')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: /Favoriler/ }));
  await fireEvent.press(await screen.findByText('Örnek favoriyi aç'));
  expect(await screen.findByText('İlan no: 2')).toBeTruthy();
});
