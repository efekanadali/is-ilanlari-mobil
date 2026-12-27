# İş İlanları Uygulaması — Intellium Mobil Staj Vaka Çalışması

İş ilanlarını listeleyen, aratan ve favorilere eklemeyi sağlayan bir mobil uygulama. React Native (Expo) ve TypeScript ile geliştirdim. React Native'i ilk kez bu projede kullandım.

- Sonsuz kaydırmalı ilan listesi ve aşağı çekerek yenileme
- API üzerinden birlikte çalışan metin araması ve şehir filtresi
- Yayından kaldırılan ilanları açıkça belirten ilan detayı
- Telefonda kalıcı olarak saklanan favoriler
- Bağlantı yokken favorileri ve kayıtlı ilan detaylarını görüntüleme

Kararlarımın gerekçeleri: [KARARLAR.md](KARARLAR.md)

## Ekran Kaydı

https://github.com/user-attachments/assets/517f3aba-e704-4b89-aed1-43fe87d2e4e4

## Test Edilen Platform

Uygulamayı gerçek bir Android telefonda Expo Go üzerinden test ettim. Geliştirme bilgisayarım Windows; telefon ve bilgisayar aynı yerel ağa (Wi-Fi veya mobil erişim noktası) bağlıydı. iOS'ta denemedim.

## Gereksinimler

- **Node.js 22.13 veya üzeri 22.x sürümü ya da 24.3 ve üzeri.** Örnek API tek başına Node.js 18 ile çalışır, ancak uygulamanın kullandığı Expo SDK 58 ve React Native 0.88 daha yeni bir sürüm ister.
- Telefonda SDK 58'i destekleyen güncel **Expo Go** veya bir Android emülatörü / iOS simülatörü

## Kurulum ve Çalıştırma

Önce depoyu indir:

```bash
git clone https://github.com/efekanadali/is-ilanlari-mobil.git
cd is-ilanlari-mobil
```

API ve uygulama aynı anda çalışmalıdır; bunun için iki terminal kullan.

### 1. Terminal: Örnek API

Proje kökünde:

```bash
cd api
node sunucu.js
```

Paket kurulumu gerekmez. Bu terminali açık bırak. `api/` klasöründeki dosyalar vaka çalışmasıyla verildiği gibidir, değiştirmedim.

Farklı durumları denemek için:

| Komut | Etkisi |
| --- | --- |
| `node sunucu.js` | Yaklaşık her 10 istekten 1'i hata verir |
| `node sunucu.js --hata=0` | Rastgele hataları kapatır |
| `node sunucu.js --hata=100` | Her isteği hatalı yapar |

Bir ilanı yayından kaldırmak için sunucu açıkken başka bir terminalde:

```bash
node -e "fetch('http://localhost:3000/api/jobs/12/close',{method:'POST'})"
```

Sunucu yeniden başlatılınca kapatılan ilanlar tekrar açılır.

### 2. Terminal: Mobil Uygulama

Proje kökünde:

```bash
npm install
npx expo start
```

- **Gerçek telefon:** Telefonu ve bilgisayarı aynı ağa bağla, terminaldeki QR kodu Expo Go ile (iOS'ta Kamera uygulamasıyla) okut.
- **Android emülatörü:** Terminalde `a` tuşuna bas.
- **iOS simülatörü (macOS):** Terminalde `i` tuşuna bas.

API adresi otomatik bulunur, kodda değişiklik gerekmez. Kullanılan adres Expo terminalinde `[API] Base URL: ...` satırında görünür.

### Telefon API'ye bağlanamıyorsa

1. `node sunucu.js` komutunun hâlâ çalıştığını kontrol et.
2. Telefonun tarayıcısında, sunucu açılırken "Gerçek telefon" satırında yazılan adresi aç. Açılmıyorsa bilgisayarının güvenlik duvarında Node.js'e yerel ağ için izin ver.
3. Adres yanlış bulunduysa `EXPO_PUBLIC_API_URL` ile kendin belirt:

   Windows (PowerShell):

   ```powershell
   $env:EXPO_PUBLIC_API_URL="http://BILGISAYAR_IP:3000"; npx expo start --clear
   ```

   macOS / Linux:

   ```bash
   EXPO_PUBLIC_API_URL="http://BILGISAYAR_IP:3000" npx expo start --clear
   ```

## Testleri Çalıştırma

```bash
npm test
npx tsc --noEmit
```

Testler için API'nin çalışması gerekmez. 73 testin kapsamı:

| Alan | Test | Neyi doğruluyor? |
| --- | --- | --- |
| Biçimlendirme | 16 | Türkçe maaş ve tarih biçimleri |
| API istemcisi ve adres çözümü | 20 | Hata türleri, iptal, zaman aşımı, API adresinin bulunması |
| Arama, sayfalama ve şehirler | 11 | Yarış durumu koruması, sayfa ve yenileme hataları, yeniden deneme |
| Favoriler | 10 | Kalıcılık, yalnızca `410` ile kapalı işaretleme, bozuk kayıtlar |
| Ekranlar ve navigasyon | 16 | Liste, detay, çevrimdışı mod, kapanan ilan, sekmeler arası geçiş |

## Proje Yapısı

```text
api/                  Vaka çalışmasıyla verilen örnek API (değiştirilmedi)
src/
  api/                API istemcisi, hata türleri ve adres çözümü
  components/         Kart, arama kutusu, uyarı gibi ortak arayüz parçaları
  context/            Favorilerin paylaşılan durumu ve API ile doğrulanması
  hooks/              İlan listesi, şehirler, ilan detayı ve bağlantı durumu
  navigation/         Sekmeler, yığınlar ve rota tipleri
  screens/            İlanlar, İlan Detayı ve Favoriler ekranları
  storage/            Favorilerin AsyncStorage'a yazılması ve okunması
  theme/              Renkler
  types/              Veri tipleri
  utils/              Maaş, tarih ve hata başlığı biçimlendirme
App.tsx               Uygulamanın giriş bileşeni
KARARLAR.md           Karar kaydı ve düşünme sorusunun yanıtı
```

Testler, ilgili klasörlerin içindeki `__tests__` dizinlerindedir.
