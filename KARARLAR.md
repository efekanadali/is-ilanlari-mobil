# Karar Kaydı

Bu dosyada projedeki en önemli beş kararımı, düşünme sorusuna yanıtımı ve eklediğim ek özellikleri gerekçeleriyle anlatıyorum.

## A) Temel Mimari Kararlar

### 1. Proje altyapısı ve navigasyon

**Karar:** Projeyi Expo (SDK 58) ve strict modda TypeScript ile kurdum. Navigasyon için React Navigation kullandım: altta `İlanlar` ve `Favoriler` sekmeleri (Bottom Tabs), her sekmenin içinde kendi Native Stack'i var. `JobDetail` ekranı iki yığında da ortak.

**Neden:** Bu projede kendi yazdığım bir yerel (native) modüle ihtiyaç yok. Expo Go sayesinde uygulamayı Android Studio veya Xcode derlemesi yapmadan gerçek telefonumda çalıştırabildim. Detayı iki yığına da koyduğum için favorilerden açılan ilandan geri dönünce Favoriler listesine, listeden açılandan dönünce İlanlar'a gidiliyor. Strict TypeScript, `salaryRange` alanının `null` olabilmesi gibi durumları derleme sırasında yakalıyor.

**Alternatif:** React Native CLI veya dosya tabanlı yönlendirme sunan Expo Router kullanabilirdim. Üç ekranlı bir uygulamada ekran yapısını tek bir dosyada (`RootNavigator.tsx`) açıkça görmeyi tercih ettim.

**Bedeli:** Expo SDK sürümüne bağlıyım; telefondaki Expo Go'nun aynı SDK'yı desteklemesi gerekiyor. Expo Go'da bulunmayan bir yerel modül gerekirse ayrı bir geliştirme derlemesine geçmem gerekir.

### 2. Durum yönetimi ve sade mimari

**Karar:** Redux, Zustand veya React Query eklemedim. Ekranlar arasında paylaşılan tek durum olan favorileri `FavoritesContext` içinde tuttum. Diğer durumları, kullanıldıkları ekrana ait özel hook'lara ayırdım: `useJobs`, `useCities`, `useJobDetail` ve `useNetworkStatus`.

**Neden:** Favoriler listede, detayda, Favoriler ekranında ve sekme rozetinde gerekiyor; ilan listesi, arama metni ve seçili şehir ise yalnızca liste ekranını ilgilendiriyor. Tek bir paylaşılan durum için kütüphane eklemek, çözdüğünden fazla kavram getirirdi. Ağ mantığını hook'larda topladığım için ekran bileşenleri ağırlıklı olarak görünümle ilgileniyor ve hook'ları ekrandan bağımsız test edebildim.

**Alternatif:** React Query sayfalama, iptal ve yeniden deneme mantığının büyük bölümünü hazır verirdi. Favoriler için Zustand da kullanılabilirdi.

**Bedeli:** İptal, sayfalama ve hata durumlarını `useJobs` içinde kendim yazdım ve bakımı bana ait. Liste sonuçları için kalıcı bir önbellek yok: filtre değişince ilanlar yeniden isteniyor ve bağlantı yokken ilan listesi açılmıyor. Ayrıca favoriler her değiştiğinde context'i kullanan ekranlar yeniden çiziliyor; kartlardaki etkisini `React.memo` ile sınırladım.

### 3. Telefonda sakladığım veriler

**Karar:** Favori ilanın yalnızca ID'sini değil, tam bir kopyasını (`FavoriteJob`) `AsyncStorage` içinde tek bir anahtar (`favorites:v1`) altında JSON olarak saklıyorum. Kayıtta şunlar var:

- **Özet alanlar:** `id`, `title`, `company`, `city`, `workType`, `postedAt`, `salaryRange`
- **Detay alanları (varsa):** `description`, `requirements`
- **Takip alanları:** `savedAt`, `status` (`active` | `closed`), `lastCheckedAt`

İlan listelerini, arama geçmişini veya başka bir kullanıcı bilgisini saklamıyorum.

**Neden:** Yalnızca ID saklasaydım bağlantı yokken favorilerde gösterecek bir şeyim olmazdı. API yayından kaldırılan ilan için `410` ile yalnızca bir hata mesajı döndürüyor, yani ilanın başlığını ve şirketini sonradan öğrenmek de mümkün olmazdı. Liste cevabında açıklama ve nitelikler bulunmadığı için, listeden eklenen favoriyi detay ekranı açıldığında veya Favoriler ekranı ilanı API'den doğruladığında bu alanlarla zenginleştiriyorum.

**Alternatif:** Yalnızca ID dizisi saklayıp her açılışta detayları API'den isteyebilirdim. Çok sayıda kayıt veya sorgulama gerekseydi SQLite tercih ederdim.

**Bedeli:** Kopya zamanla eskiyebilir; bu yüzden çevrimdışıyken güncelliğin doğrulanamadığını ekranda belirtiyorum. Her değişiklikte bütün liste yeniden yazılıyor; bu, favori sayısının az olacağı varsayımına dayanıyor. Listeden eklenip bağlantı varken bir daha hiç açılmayan bir favorinin açıklaması çevrimdışı görünmüyor, yalnızca özeti ve bir bilgi notu görünüyor.

### 4. Arama yarış durumu ve liste performansı

**Karar:** Aramada üç önlemi birlikte kullandım: 300 ms debounce, önceki isteğin `AbortController` ile iptali ve her istekte artan bir `requestId`. Liste için `FlatList` kullandım; `JobCard` bileşenini `React.memo` ile sardım, `renderItem` ve dokunma işlevlerini `useCallback` ile sabitledim, `initialNumToRender`, `maxToRenderPerBatch` ve `windowSize` değerlerini ayarladım. Sonraki sayfa yüklenemezse mevcut ilanları koruyup listenin altında "Tekrar dene" satırı gösteriyorum.

**Neden:** `api/sunucu.js` 1-2 karakterlik aramalara 2500 ms, diğerlerine 300-1000 ms sonra cevap veriyor. Kullanıcı "a" yazıp ardından "analist" yazdığında eski cevap yenisinden sonra gelebilir. Debounce gereksiz istekleri azaltıyor ama bu sorunu tek başına çözmüyor. İptal edilen isteğin cevabı bir şekilde yine gelirse, `requestId` eşleşmediği için ekrana yazılmıyor. Sayfalamada ise her 10 istekten yaklaşık 1'i hata verdiğinden, yüklenmiş ilanları silmek kullanıcıyı sürekli başa döndürürdü.

**Alternatif:** Yalnızca debounce kullanabilir veya cevap gelince arama metnini karşılaştırabilirdim. Liste için FlashList eklenebilirdi; 500 kayıtlık bu veri için ek bağımlılık almadan `FlatList` ayarlarıyla ilerlemeyi tercih ettim.

**Bedeli:** Debounce her aramaya 300 ms ekliyor. Yeni aramada eski sonuçları hemen kaldırdığım için kısa süreli bir yükleniyor göstergesi çıkıyor; bunu, ekranda başka bir aramanın sonucunu göstermeye tercih ettim. `removeClippedSubviews` ayarını iOS'ta boş hücre bırakabildiği için yalnızca Android'de açtım.

### 5. Belirtilmeyen uç durumlar ve bilinçli olarak yapmadıklarım

**Karar:**

- Bir favoriyi yalnızca HTTP `410` geldiğinde `closed` olarak işaretliyorum. `500`, `404` ve ağ hatalarında favorinin mevcut durumunu değiştirmiyorum.
- "İlana Başvur" butonu eklemedim.
- `salaryRange: null` ise maaş alanını, `requirements: []` ise "Aranan Nitelikler" bölümünü tamamen gizliyorum. Kartta uzun başlıkları 2 satırla sınırladım; tam başlık detay ekranında görünüyor.

**Neden:** Örnek API isteklerin yaklaşık %10'unda rastgele `500` döndürüyor. Her hatayı "ilan kapandı" saysaydım, yayındaki ilanlar yanlışlıkla kapalı görünürdü. API'de başvuru uç noktası olmadığı için başvuru butonu işlevsiz kalır ve kullanıcıyı yanıltırdı. Boş başlıklar da eksik yüklenmiş bir ekran izlenimi verirdi.

**Alternatif:** `500` alan favorileri otomatik olarak birkaç kez yeniden deneyebilir veya kartta "doğrulanamadı" diye işaretleyebilirdim. Maaşı olmayan ilanlarda "Maaş belirtilmemiş" yazabilirdim.

**Bedeli:** Doğrulama sırasında `500` alan bir favori, bir sonraki kontrole kadar eski durumuyla görünüyor ve kullanıcı bu ilanın kontrol edilemediğini ayrıca görmüyor. Maaş alanı gizlendiğinde de kullanıcıya bilginin ilanda hiç verilmediğini açıkça söylemiyorum.

## B) Düşünme Sorusu: Zeynep Senaryosu

Zeynep bir ilanı favorilerine ekliyor, ertesi gün ilan yayından kaldırılıyor. Zeynep favorilerini önce internet yokken, sonra internet varken açıyor.

### 1. Zeynep her iki durumda ekranda ne görmeli? Neden?

**İnternet yokken:** Zeynep kaydettiği favori listesini görmeye devam etmeli. Üstteki uyarı bandı durumu açıkça söylemeli: *"Çevrimdışı mod — Kaydedilen favoriler gösteriliyor, güncellik doğrulanamıyor."* Uygulama bu anda ilanın kaldırıldığını bilemez. İlanı ne kapalı göstermek ne de hâlâ yayında olduğunu ima etmek doğru olur; dürüst olan, bilgilerin telefondaki kayıttan geldiğini belirtmektir. Bu projede ek özellik olarak kayıtlı ilanın detayı da benzer bir uyarıyla açılıyor.

**İnternet varken:** Uygulama favorileri API'den doğrulamalı. `410` dönen ilan listeden sessizce silinmemeli; **"Yayından Kaldırıldı"** rozetiyle ve son bilinen bilgileriyle görünmeye devam etmeli. Zeynep isterse kalp butonuyla favoriden çıkarabilmeli. Sessizce silseydim Zeynep "Eklediğim ilan nereye gitti?" diye düşünür, bunu uygulamanın hatası sanabilirdi. Ne zaman çıkaracağına kendisi karar vermeli.

### 2. Bunun için telefonda hangi bilgileri saklardın?

Yalnızca ilan ID'si yeterli olmazdı. Şunları saklıyorum:

| Amaç | Alanlar |
| --- | --- |
| Çevrimdışı gösterim | `id`, `title`, `company`, `city`, `workType`, `postedAt`, `salaryRange`, varsa `description` ve `requirements` |
| Durum takibi | `savedAt`, `status` (`active` \| `closed`), `lastCheckedAt` |

`status` alanını sakladığım için kapandığı bir kez öğrenilen ilan, daha sonra internet yokken de rozetiyle görünüyor.

### 3. Projedeki karşılığı

Bu çözümü yalnızca yazılı bırakmadım, uçtan uca kodladım. Doğrulama `FavoritesContext` içindeki `syncFavoritesStatus` işlevinde, görünümler `FavoritesScreen` ve `JobDetailScreen` ekranlarında. Senaryonun iki yarısını da `src/screens/__tests__/offlineFavorites.test.tsx` dosyasındaki otomatik testlerle doğruladım.

## C) Ek Özellikler

### Zeynep senaryosu ve çevrimdışı ilan detayı

**Neden ekledim:** Vaka belgesi bağlantı yokken favori listesinin görünmesini yeterli sayıyor. Ancak bir ilanı kaydeden kullanıcı çoğunlukla açıklamasını yeniden okumak ister.

**Projeye katkısı:** Kayıtlı favorinin açıklaması ve nitelikleri bağlantı yokken de okunabiliyor. Favoriler ekranı açıldığında, aşağı çekildiğinde veya bağlantı geri geldiğinde ilanlar yeniden kontrol ediliyor. `410` dönen ilan işaretleniyor, `500` hatası ise yanlış bir "kapandı" bilgisine yol açmıyor. Bağlantı durumunu izlemek için `@react-native-community/netinfo` paketini ekledim.

### Çok katmanlı API adres çözümleyici

**Neden ekledim:** API adresi emülatörde ve gerçek telefonda farklı; bilgisayarın yerel IP'si de ağ değiştikçe değişiyor. Adresi her seferinde kodda değiştirmek istemedim.

**Projeye katkısı:** `src/api/config.ts` adresi şu sırayla belirliyor:

1. `EXPO_PUBLIC_API_URL` ortam değişkeni
2. Expo geliştirme sunucusunun adresi: `hostUri`, `debuggerHost`, `linkingUri`, `scriptURL` değerlerinden ilk geçerli yerel IP
3. Platform varsayılanı: Android için `http://10.0.2.2:3000`, diğerleri için `http://localhost:3000`

Seçilen adres geliştirme sırasında terminale `[API] Base URL:` satırıyla yazılıyor.

### 73 otomatik test

**Neden ekledim:** Vaka belgesi en az iki davranış için test istiyor. Yarış durumu, `410` ve çevrimdışı akış gibi zamanlamaya veya hataya bağlı davranışları her değişiklikte elle denemek güvenilir olmazdı.

**Projeye katkısı:** Testler kısa arama yarış durumunu, sayfalama ve yenileme hatalarını, favori kalıcılığını, çevrimdışı modu, kapanan ilanları, API hata ayrımını, adres çözümünü ve Türkçe biçimlendirmeyi kapsıyor.
