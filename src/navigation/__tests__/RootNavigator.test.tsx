import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '../../../App';

jest.mock('../../api/client', () => {
  const summary = {
    id: 1,
    title: 'Veri Bilimci',
    company: 'Örnek Medya',
    city: 'Ankara',
    workType: 'Staj',
    postedAt: '2026-12-23',
    salaryRange: null,
  };
  return {
    fetchCities: async () => ['Ankara'],
    fetchJobs: async () => ({
      items: [summary],
      page: 1,
      pageSize: 20,
      totalCount: 1,
      hasNext: false,
    }),
    fetchJobDetail: async () => ({ ...summary, description: 'Açıklama', requirements: [] }),
  };
});

it('listeden eklenen favori sekmede sayılır ve iki sekmeden de detayı açılır', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByLabelText('Veri Bilimci: favorilere ekle'));
  expect(screen.getByRole('button', { name: /Favoriler/ })).toHaveTextContent(/1/);

  await fireEvent.press(screen.getByText('Veri Bilimci'));
  expect(await screen.findByText('Açıklama')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: /Favoriler/ }));
  expect(await screen.findByText('1 kayıtlı ilan')).toBeTruthy();
  await fireEvent.press(screen.getByText('Veri Bilimci'));
  expect(await screen.findByText('Açıklama')).toBeTruthy();
});
