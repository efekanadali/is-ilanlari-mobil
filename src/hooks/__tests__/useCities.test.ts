import { act, renderHook } from '@testing-library/react-native';

import { ApiError, fetchCities } from '../../api/client';
import { useCities } from '../useCities';

jest.mock('../../api/client', () => ({
  ...jest.requireActual<typeof import('../../api/client')>('../../api/client'),
  fetchCities: jest.fn(),
}));

it('hata sonrası yeniden denenince şehirleri yükler', async () => {
  jest
    .mocked(fetchCities)
    .mockRejectedValueOnce(new ApiError('server', 'Hata', 500))
    .mockResolvedValueOnce(['Ankara', 'İzmir']);

  const { result } = await renderHook(() => useCities());
  expect(result.current).toMatchObject({ cities: [], hasError: true });

  await act(async () => result.current.retry());
  expect(result.current).toMatchObject({ cities: ['Ankara', 'İzmir'], hasError: false });
});
