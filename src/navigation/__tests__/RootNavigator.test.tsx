import { fireEvent, render, screen } from '@testing-library/react-native';
import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

import App from '../../../App';

// Test ortamında yerel güvenli alan ölçümü olmadığı için kütüphanenin kendi taklidi kullanılır.
jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);
jest.mock('../../api/client', () => ({
  fetchCities: async () => ['Ankara'],
  fetchJobs: async () => ({
    items: [
      {
        id: 1,
        title: 'Veri Bilimci',
        company: 'Örnek Medya',
        city: 'Ankara',
        workType: 'Staj',
        postedAt: '2026-12-23',
        salaryRange: null,
      },
    ],
    page: 1,
    pageSize: 20,
    totalCount: 1,
    hasNext: false,
  }),
}));

it('her iki sekmeden de ilan detayına geçer', async () => {
  await render(<App />);

  await fireEvent.press(await screen.findByText('Veri Bilimci'));
  expect(await screen.findByText('İlanın ayrıntıları burada yer alacak.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: /Favoriler/ }));
  await fireEvent.press(await screen.findByText('Örnek favoriyi aç'));
  expect(await screen.findByText('İlan no: 2')).toBeTruthy();
});
