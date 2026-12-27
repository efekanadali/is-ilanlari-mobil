import { resolveApiBaseUrl } from '../config';

describe('resolveApiBaseUrl', () => {
  it('önce ortam değişkenini kullanır ve sondaki eğik çizgiyi atar', () => {
    expect(
      resolveApiBaseUrl({
        envUrl: 'http://10.1.1.5:4000/',
        hostUri: '192.168.1.20:8081',
        platform: 'android',
      }),
    ).toBe('http://10.1.1.5:4000');
  });

  it('geliştirme sunucusunun LAN adresinden API adresini üretir', () => {
    expect(resolveApiBaseUrl({ hostUri: '192.168.1.20:8081', platform: 'android' })).toBe(
      'http://192.168.1.20:3000',
    );
  });

  it.each([undefined, '', 'localhost:8081', '127.0.0.1:8081', 'abc.exp.direct'])(
    'hostUri "%s" ise platformun varsayılan adresine döner',
    (hostUri) => {
      expect(resolveApiBaseUrl({ hostUri, platform: 'android' })).toBe('http://10.0.2.2:3000');
      expect(resolveApiBaseUrl({ hostUri, platform: 'ios' })).toBe('http://localhost:3000');
    },
  );
});
