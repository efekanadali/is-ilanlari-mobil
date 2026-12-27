import { REQUEST_TIMEOUT_MS, resolveApiBaseUrl } from '../config';

describe('resolveApiBaseUrl', () => {
  it('önce ortam değişkenini kullanır ve sondaki eğik çizgiyi atar', () => {
    expect(
      resolveApiBaseUrl({
        envUrl: 'http://10.1.1.5:4000/',
        devServerUris: ['192.168.1.20:8081'],
        platform: 'android',
      }),
    ).toBe('http://10.1.1.5:4000');
  });

  it.each([
    '192.168.1.20:8081',
    'exp://192.168.1.20:8081',
    'exp://192.168.1.20:8081/--/',
    'http://192.168.1.20:8081/index.ts.bundle?platform=android&dev=true',
  ])('"%s" değerinden bilgisayarın LAN adresini çıkarır', (uri) => {
    expect(resolveApiBaseUrl({ devServerUris: [uri], platform: 'android' })).toBe(
      'http://192.168.1.20:3000',
    );
  });

  it('boş veya kullanılamayan değerleri atlayıp ilk geçerli adresi seçer', () => {
    expect(
      resolveApiBaseUrl({
        devServerUris: [undefined, '127.0.0.1:8081', 'exp://10.0.0.7:8081', '192.168.1.20:8081'],
        platform: 'android',
      }),
    ).toBe('http://10.0.0.7:3000');
  });

  it('geçerli adres yoksa platformun varsayılanına döner', () => {
    const devServerUris = [undefined, null, '', 'localhost:8081', 'exp://abc.exp.direct'];
    expect(resolveApiBaseUrl({ devServerUris, platform: 'android' })).toBe('http://10.0.2.2:3000');
    expect(resolveApiBaseUrl({ devServerUris, platform: 'ios' })).toBe('http://localhost:3000');
  });
});

it('zaman aşımı, API’nin en yavaş cevabından belirgin biçimde uzundur', () => {
  const slowestResponseMs = 2500;
  expect(REQUEST_TIMEOUT_MS).toBeGreaterThanOrEqual(slowestResponseMs * 3);
});
