# Rotam — Uçuş Keşfi

[English](README.md) · **Türkçe**

İstanbul → Antalya uçuşlarını karşılaştırmak, sunucu tarafında filtreleyip sıralamak ve
beğenilen uçuşları kalıcı olarak favorilere kaydetmek için React Native (Expo) + TypeScript
uygulaması.

| Liste                                      | Detay                                       | Favoriler (boş)                                        | Hata                                       | Boş sonuç                                |
| ------------------------------------------ | ------------------------------------------- | ------------------------------------------------------ | ------------------------------------------ | ---------------------------------------- |
| ![Uçuş listesi](docs/screenshots/list.png) | ![Uçuş detayı](docs/screenshots/detail.png) | ![Boş favoriler](docs/screenshots/favorites-empty.png) | ![Hata durumu](docs/screenshots/error.png) | ![Boş sonuç](docs/screenshots/empty.png) |

| Android: filtre ve sıralama                                                  | Android: favoriler                                              |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Android'de filtrelenmiş liste](docs/screenshots/android-list-filtered.png) | ![Android'de favoriler](docs/screenshots/android-favorites.png) |

## İçindekiler

1. [Kurulum ve çalıştırma](#1-kurulum-ve-çalıştırma)
2. [Doğrulanan platform](#2-doğrulanan-platform)
3. [Testler](#3-testler)
4. [Mimari kararlar](#4-mimari-kararlar)
5. [Kabul kriterleri nerede karşılanıyor](#5-kabul-kriterleri-nerede-karşılanıyor)
6. [P1 — yapılanlar ve doğrulama](#6-p1--yapılanlar-ve-doğrulama)
7. [Bilinen eksikler](#7-bilinen-eksikler)
8. [Güvenlik](#8-güvenlik)
9. [Harcanan süre](#9-harcanan-süre)
10. [Yapay zekâ kullanımı](#10-yapay-zekâ-kullanımı)

## 1. Kurulum ve çalıştırma

**Sürümler**

|              | Sürüm                                       |
| ------------ | ------------------------------------------- |
| Node         | 24.2.0 (18+ yeterli)                        |
| npm          | 11.3.0 — kilit dosyası: `package-lock.json` |
| Expo SDK     | 58 (`expo` 58.1.1, `expo-router` 58.0.34)   |
| React Native | 0.88.1                                      |
| React        | 19.3.0                                      |
| TypeScript   | 6.0.3 (strict)                              |

**Adımlar**

```bash
npm install

# 1. terminal — mock servis (http://localhost:4000)
npm run mock

# 2. terminal — uygulama
npm run ios        # iOS Simulator (Expo Go)
npm run android    # Android Emulator (Expo Go)
```

Mock servisin doğrulaması: `curl "http://localhost:4000/flights?page=1&limit=8&sort=price"`
ilk üç kayıt `FL004`, `FL009`, `FL006` olmalı.

**Servis adresi.** Ayar gerekmez: uygulama mock servisi, JS paketini sunan bilgisayarda
(Expo dev sunucusunun adresi, port 4000) arar. Bu adres iOS Simulator, Android Emulator ve
aynı ağdaki fiziksel cihazdan erişilebilir. Farklı bir adres için:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.50:4000 npm run ios
```

**Senaryoları denemek** (uygulama açıkken, ayrı terminalden):

```bash
curl localhost:4000/debug/fail-once            # sonraki istek 500 → "Tekrar dene"
curl "localhost:4000/debug/mode?value=slow"    # 3 sn gecikme → yükleniyor durumları
curl "localhost:4000/debug/mode?value=race"    # sırasız yanıtlar
curl "localhost:4000/debug/empty?value=on"     # boş sonuç
curl localhost:4000/debug/reset
```

## 2. Doğrulanan platform

| Platform | Cihaz                                  | Nasıl                      |
| -------- | -------------------------------------- | -------------------------- |
| iOS      | iPhone 16 Pro Max simülatörü, iOS 18.3 | Expo Go                    |
| iOS      | iPhone 17 Pro (fiziksel cihaz)         | Expo Go, aynı Wi-Fi ağında |
| Android  | Pixel emülatörü, Android 15 (API 35)   | Expo Go 58.0.6             |

**Android emülatöründe** elle denenen akışlar: liste ve toplam sayı; sıralama ve "Yalnızca
direkt" (17 uçuş); son sayfaya kadar kaydırma ("Tüm uçuşlar listelendi"); detayı açıp geri
dönünce filtre, sıralama ve kaydırma konumunun korunması; favoriye ekleme ve Favoriler sekmesinde
görünmesi; uygulama tamamen kapatılıp açıldıktan sonra favorilerin durması; `/debug/fail-once`
ile hata ekranı ve "Tekrar dene"; `/debug/mode?value=race` altında filtrenin hızlı değiştirilmesi
(ekranda son seçim kaldı).

**Fiziksel iPhone'da:** listenin mock servisten gelmesi, **uygulama tamamen kapatılıp
açıldıktan sonra favorilerin korunması** ve VoiceOver ile tur (kart, favori butonu, sıralama
seçenekleri, "Yalnızca direkt" anahtarı).

**iOS simülatöründe:** liste, detay (ertesi gün varan FL024 dahil), boş favoriler, hata ve boş
sonuç ekranları, bozuk kimlikli derin bağlantı.

Servis adresi iki platformda da ayarsız çözüldü; Android'de düz HTTP için ek yapılandırma
gerekmedi (Expo Go).

## 3. Testler

```bash
npm test             # 88 test, 13 dosya
npm run check        # lint + typecheck + test
```

| Katman     | Dosya                                                     | Ne doğrular                                                                                                                             |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Birim      | `src/api/flights-api.test.ts`                             | Filtre/sıralama parametrelerinin üretimi, hata gövdesinin `ApiError`'a çevrilmesi, iptal, zaman aşımı, sözleşmeye uymayan yanıtın reddi |
| Birim      | `src/features/flights/flight-list-filters.test.ts`        | Varsayılan filtre ve istek parametreleri                                                                                                |
| Birim      | `src/features/flights/flight.test.ts`                     | Bagaj `0` / `null` ayrımı, direkt/aktarmalı, ertesi gün varış                                                                           |
| Birim      | `src/features/flights/flight-list-state.test.ts`          | Yükleniyor / hata / boş / içerik durumlarının türetilmesi                                                                               |
| Birim      | `src/utils/*.test.ts`                                     | Fiyat, süre, saat ve tarih biçimlendirme; cihaz saat diliminden bağımsızlık                                                             |
| Birim      | `src/features/favorites/favorites-store.test.ts`          | Ekle/çıkar, yeniden açılışta geri yükleme, açılışta kayıtların silinmemesi                                                              |
| Ekran      | `src/screens/flight-list/flight-list-screen.test.tsx`     | Sayfalama, tek istek garantisi, filtre değişiminde sıfırlama, tekrar dene, boş durum, sırasız yanıt                                     |
| Ekran      | `src/screens/flight-detail/flight-detail-screen.test.tsx` | Tarihler, bagaj metinleri, favori, hata ve bulunamadı durumları                                                                         |
| Ekran      | `src/screens/favorites/favorites-screen.test.tsx`         | Boş durum, çıkarma, liste ile anında tutarlılık, kayıtlı kopyanın tazelenmesi, depolama hatası mesajı                                   |
| Bileşen    | `src/components/app-error-boundary.test.tsx`              | Hata sınırı hata metnini göstermiyor, tekrar dene sunuyor                                                                               |
| Navigasyon | `src/app-navigation.test.tsx`                             | Gerçek rota ağacıyla: detaydan dönünce filtre, sıralama ve sayfalar korunuyor                                                           |

Ekran testleri `fetch`'i, `case-kit` sözleşmesini aynı `flights.json` ile bellekte uygulayan
bir sahte servisle değiştirir (`src/test-utils/fake-flights-server.ts`). Hook'lar ve API modülü
mock'lanmaz; test, uygulamanın gerçekten gönderdiği istek parametrelerini görür. Snapshot testi
yoktur.

## 4. Mimari kararlar

```
src/
  app/          Expo Router rotaları — yalnızca rota dosyaları, mantık içermez
  screens/      Ekran gövdeleri ve o ekrana özel bileşenler
  components/   Birden fazla ekranda kullanılan arayüz (FlightCard, Button, StateView)
  features/
    flights/    Uçuş modeli, filtreler, liste ve detay hook'ları
    favorites/  Favori store'u, depolama, favori butonu
  api/          HTTP istemcisi, uç noktalar, wire tipleri, hata tipi
  utils/        Saf biçimlendiriciler
  theme/        Renk, boşluk, tipografi belirteçleri
case-kit/       Verilen mock servis (olduğu gibi)
```

Bağımlılık yönü tek: `app → screens → features → api`. `src/app`, `src/screens` ve
`src/components` altında `fetch` veya API istemcisinin doğrudan kullanımı bir ESLint kuralıyla
hata sayılır.

**Expo + Expo Router.** Case native modül gerektirmiyor; Expo Go ile build almadan simülatörde
ve cihazda çalışıyor. Detay rotası sekmelerin _üstündeki_ kök stack'te: hem Uçuşlar hem
Favoriler'den açılıyor ve açıkken liste ekranı altta mount kalıyor. Filtre, sıralama, yüklenmiş
sayfalar ve kaydırma konumunun geri dönüşte korunması bunun doğal sonucu.

**Sunucu verisi için TanStack Query.** Sayfalama, önbellek, iptal ve yükleniyor/hata durumu
gerektiren veri sunucu verisidir; bunu elle yazmak aynı şeyin daha hatalı bir kopyası olurdu.
Üç ayar bilinçli:

- _Filtreler sorgu anahtarının parçası._ Her sıralama/filtre kombinasyonunun sayfaları ayrı
  kayıtta durur. Seçim değişince sayfalama kendiliğinden 1'den başlar ve eski sonuç yenisine
  karışamaz; "sıfırlamayı unutma" diye bir hata türü kalmaz.
- _`retry: false`._ Hata kullanıcıya gösterilir ve "Tekrar dene" onun kararıdır; arka planda
  sessizce tekrarlanmaz.
- _Liste sorgusunda `gcTime: 0`._ Ayrılınan kombinasyonun sayfaları atılır; daha önce görülen
  bir seçime dönüldüğünde de sayfa 1'den başlanır.

**Aynı sayfanın iki kez istenmemesi.** `onEndReached` kaydırmada, layout değişiminde ve art arda
tetiklenebilir. İki katman var: (1) sonraki sayfa yalnızca sayfa varsa, istek sürmüyorsa ve
önceki deneme başarısız olmadıysa istenir; (2) `fetchNextPage({ cancelRefetch: false })`.
İkincisi gerekli: iki olay React yeniden render etmeden gelirse ikisi de eski
`isFetching = false` değerini görür ve varsayılan davranış süren isteği iptal edip yeniden
gönderir. Bunu geliştirme sırasında test yakaladı.

**Durumlar tek değerden.** Liste gövdesi `loading | error | empty | content` değerlerinden
yalnızca birini çizer (`flight-list-state.ts`); üst üste binme yapısal olarak mümkün değil.
Sonraki sayfanın ilerlemesi ve hatası listenin altında, satır içi gösterilir; yüklü uçuşlar
ekranda kalır ve "Tekrar dene" yalnızca başarısız sayfayı ister.

**Favoriler için Zustand + AsyncStorage.** Favoriler üç ekranda okunan küçük bir istemci
state'i; tek store, seçicilerle. `persist` middleware'i yerine açık bir `hydrate()` var, çünkü
case'in kuralı burada görünür olmalı: `hydrated` false iken store **hiç yazmaz**. Açılışta boş
başlangıç state'i depolamaya gidemez; depolama okunamazsa da yazılmaz ("okuyamadım" ile "boş"
aynı şey değil). Yazmalar sıraya alınır.

**Favoride uçuşun tamamı saklanır** (kimlik değil). Favoriler ekranı ağ beklemeden açılır ve
ayrı bir yükleniyor/hata durumu gerektirmez. Bedeli kaydın bayatlayabilmesidir; bunu iki şey
hafifletir: favoriler ekranı açıldığında kayıtlı uçuşlar tek istekle (`GET /flights?ids=`)
tazelenir, detay ekranı da kayıtlı kopyayı hemen gösterip güncel veriyi arka planda çeker.
Tazeleme en iyi çaba esasına göre çalışır: sürerken ve başarısız olursa kayıtlı kopya ekranda
kalır, kullanıcıya hata gösterilmez.

**Wire tipi ile ekran modeli ayrı.** `FlightDto` sözleşmedir; ekranlar `Flight` ile çalışır
(`toFlight`). Bagaj üç durumlu bir tiptir (`included` / `not-included` / `unknown`): `0` ile
`null`'ın `if (!baggageKg)` ile karıştırılması derleme zamanında engellenir.

**Saat, tarih ve fiyat elle biçimlendirilir.** Saatler sabit UTC+3 ile hesaplanır (Türkiye 2016'dan
beri yaz saati uygulamıyor), cihazın saat dilimi sonucu etkilemez; testler farklı `TZ`
değerleriyle de geçer. `Intl` çıktısı JS motorunun dil verisine bağlı olduğu için tek dilli bu
uygulamada tercih edilmedi.

**Stil.** `StyleSheet` + küçük bir tema dosyası. Koyu tema, animasyon ve UI kiti kapsam dışı.

**Erişilebilirlik.** Sıralama `radio` + `checked`, filtre yerel `Switch`, favori `selected`
durumunu bildirir. Seçili durumlar renk dışında biçim veya işaretle de belli (onay işareti,
dolu/boş kalp). Kartın tek cümlelik erişilebilir adı var; favori butonu kartın dokunulabilir
alanının içinde değil yanında durduğu için hem detay navigasyonunu tetiklemez hem de ekran
okuyucu ona ayrı ulaşır. Dokunma alanları en az 44pt, hatalar `alert` olarak duyurulur.

## 5. Kabul kriterleri nerede karşılanıyor

| Madde                                     | Uygulama                                            | Test                                                       |
| ----------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------- |
| 2.1 Liste, toplam sayı, detay açma        | `screens/flight-list`, `components/flight-card.tsx` | `flight-list-screen.test.tsx`                              |
| 2.1 Favori detay açmaz                    | `flight-card.tsx` (kardeş öğe)                      | `favorites-screen.test.tsx`                                |
| 2.2 Sayfalama, tek istek, `hasMore`       | `features/flights/use-flight-list.ts`               | `flight-list-screen.test.tsx`                              |
| 2.3 Sunucu tarafı filtre/sıralama         | `flight-list-filters.ts`, `api/flights-api.ts`      | `flights-api.test.ts`, `flight-list-filters.test.ts`       |
| 2.3 Sayfalama sıfırlama                   | `flight-query-keys.ts`                              | `flight-list-screen.test.tsx`                              |
| 2.3 Boş filtre + temizle                  | `screens/flight-list/index.tsx`                     | `flight-list-screen.test.tsx`                              |
| 2.4 Tarih, bagaj `0` / `null`             | `screens/flight-detail`, `flight-labels.ts`         | `flight-detail-screen.test.tsx`, `flight.test.ts`          |
| 2.4 Geri dönüşte liste korunur            | `app/_layout.tsx` (rota yapısı)                     | `app-navigation.test.tsx`                                  |
| 2.5 Favoriler, anında tutarlılık          | `features/favorites`                                | `favorites-screen.test.tsx`                                |
| 2.5 Kalıcılık, açılışta silmeme           | `favorites-store.ts`                                | `favorites-store.test.ts`                                  |
| 2.6 Yükleniyor / boş / hata / tekrar dene | `flight-list-state.ts`, `components/state-view.tsx` | `flight-list-state.test.ts`, `flight-list-screen.test.tsx` |
| 2.7 En az iki davranış testi              | —                                                   | 88 test                                                    |

## 6. P1 — yapılanlar ve doğrulama

İkisi de yapıldı.

**1. Hata sonrası "Tekrar dene" ile başarılı liste (ekran etkileşim testi).**
`flight-list-screen.test.tsx` → _recovers from a failed first load with "Tekrar dene"_: ilk istek
500 döner, hata ekranı görünür, butona basılır, liste görünür. Ayrıca sonraki sayfa hatası için:
yüklü uçuşlar kalır, kendiliğinden tekrar denenmez, buton yalnızca o sayfayı ister.
Simülatörde `/debug/fail-once` ile hata ekranı görüldü.

**2. Sırasız yanıt dayanıklılığı.**
Ayrı bir mekanizma yazılmadı; tasarımın sonucu. Yanıt, ait olduğu filtre kombinasyonunun kaydına
yazılır ve ekran yalnızca güncel kombinasyonu okur; ayrılınan isteğe `AbortSignal` ile iptal
gönderilir.
Test: _shows the latest selection even when an older response arrives last_ — üç istek
bekletilir, yanıtlar **ters sırada** teslim edilir, ekranda son seçimin sonucu kalır. Sahte
servis iptal sinyalini bilerek yok sayar; iptalin yetişmediği en kötü durum sınanır.
Testin gerçekten bir şey yakaladığını görmek için filtreler sorgu anahtarından geçici olarak
çıkarıldı: bu test dahil 6 test kırıldı, geri alınınca geçti.
Elle: Android emülatöründe `curl "localhost:4000/debug/mode?value=race"` sonrası filtre ve
sıralama art arda beş kez değiştirildi; ekranda son seçimin sonucu (fiyata göre, 17 direkt uçuş)
kaldı.

## 7. Bilinen eksikler

- **Favori tazelemesi oturumda bir kez yapılır** (favoriler ekranı ilk açıldığında). Uygulama
  açıkken değişen bir fiyat, o uçuşun detayı açılana ya da uygulama yeniden başlatılana kadar
  eski görünür.
- **Hidrasyon sırasında** (milisaniyeler) favori butonu devre dışıdır; bu sürede yapılan
  dokunuş kuyruğa alınmaz.
- **Çekerek yenileme yok.** Veri sabit olduğu için `staleTime: Infinity`; gerçek fiyat verisinde
  kısa bir tazelik süresi ve yenileme gerekir.
- **Ekran testlerinde** `FlatList` sanallaştırması nedeniyle ikinci sayfanın kartları değil,
  gönderilen istekler ve altbilgi durumu doğrulanır.
- **Uçtan uca (E2E) test yok.** Cihaz üzerindeki akışlar elle doğrulandı; bir sonraki adım
  Maestro ile "favorile → kapat → aç" akışını otomatikleştirmek olurdu.
- **TalkBack ile elle tur yapılmadı**; Android'de erişilebilirlik rol ve adları yalnızca
  testlerle doğrulanıyor (iOS'ta VoiceOver ile denendi).
- **Android'de yalnızca emülatörde** denendi, fiziksel Android cihazda değil.

Kapatılanlar: Android doğrulaması, favori kopyasının tazelenmesi, depolama okunamadığında
kullanıcıya mesaj ve tekrar deneme, CI (`.github/workflows/ci.yml`: lint, tip kontrolü, test).

## 8. Güvenlik

Uygulamada giriş, ödeme ya da kişisel veri yok; risk yüzeyi küçük. Yine de uygulamanın
kontrolü dışındaki üç girdi (ağ yanıtı, cihaz depolaması, derin bağlantı) sınırda doğrulanıyor.

| Konu                       | Önlem                                                                                                                                                                                              | Nerede                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Sunucu yanıtına güven      | Yanıt gövdesi çalışma zamanında sözleşmeye göre doğrulanır; uymayan yanıt ekranı çökertmez, "Tekrar dene" sunan hataya dönüşür                                                                     | `api/flight-response-guards.ts`               |
| Yanıt vermeyen sunucu      | İstekler 15 sn sonra zaman aşımına uğrar; hiçbir ekran sonsuza kadar beklemez                                                                                                                      | `api/http-client.ts`                          |
| Depolamadaki veriye güven  | Favoriler okunurken her kayıt tam olarak doğrulanır; bozuk ya da değiştirilmiş kayıt atılır. Aksi halde tek bozuk kayıt uygulamayı her açılışta çökertirdi                                         | `features/favorites/favorites-storage.ts`     |
| Derin bağlantı parametresi | `flight/[id]` içindeki kimlik biçim kontrolünden geçer; kimliğe benzemeyen değer ağa hiç gönderilmez. Geçerli kimlikler URL'ye `encodeURIComponent` ile yazılır                                    | `features/flights/flight.ts`, `use-flight.ts` |
| Hata metinlerinin sızması  | Kullanıcıya gösterilen tüm hata metinleri uygulamada yazılıdır; sunucunun ya da istisnanın kendi metni ekrana basılmaz                                                                             | `api/api-error.ts`                            |
| Beklenmeyen render hatası  | Kök hata sınırı, uygulamanın kapanması yerine nötr bir mesaj ve "Tekrar dene" gösterir                                                                                                             | `components/app-error-boundary.tsx`           |
| Gizli bilgi                | Repoda anahtar, parola ya da token yok (geçmiş tarandı). `EXPO_PUBLIC_*` değişkenleri pakete gömüldüğü için yalnızca gizli olmayan servis adresi için kullanılıyor; `.env` dosyaları yok sayılıyor | `.gitignore`                                  |
| Saklanan veri              | Yalnızca favori uçuşlar, şifresiz AsyncStorage'da. Hassas veri olmadığı için güvenli depolama (Keychain/Keystore) gerekmiyor                                                                       | —                                             |

**Bağımlılık taraması.** `npm audit` yüksek ya da kritik bulgu göstermiyor. Orta seviyedeki 22
bulgunun tamamı `glob` / `minimatch` kaynaklı ve Expo CLI ile Jest'in derleme zamanı
bağımlılıklarında; uygulama paketine girmiyorlar. Önerilen düzeltme Expo'yu SDK 52'ye düşürmek
olduğu için uygulanmadı.

**Bilinçli olarak yapılmayanlar.** Mock servis düz HTTP ile çalışıyor; gerçek bir serviste
yalnızca HTTPS kullanılmalı ve sertifika sabitleme değerlendirilmeli. Kimlik doğrulama, istek
imzalama ve kök/jailbreak tespiti case kapsamında değil.

## 9. Harcanan süre

Okuma, planlama, kurulum, geliştirme, test ve README dahil toplam: **2 saat 15 dakika**
(6 saatlik sınırın altında). Süre, çalışma boyunca açık tutulan bir geri sayım sayacıyla
ölçüldü. Yapay zekâ desteği kodun yazım süresini belirgin biçimde kısalttı.

## 10. Yapay zekâ kullanımı

Geliştirmede **Claude Code** (Anthropic) kullandım.

**Nerede yararlandım**

- _Planlama:_ case'in kabul kriterlerine bölünmesi, faz planı ve mimari seçeneklerin
  karşılaştırılması (TanStack Query / elle state, kimlik / tam kayıt saklama gibi).
- _Kod:_ ekranların, bileşenlerin, veri katmanının ve testlerin yazımı yapay zekâ ile yapıldı.
- _Dokümantasyon:_ bu README'nin taslağı.

**Benim yaptıklarım**

- Çalışma şeklini ve kapsamı belirledim: işin fazlara bölünmesi, her faz için ayrı branch ve
  pull request, P0'ın eksiksiz olması, testlerin fazların içinde yazılması.
- Her fazın pull request'ini birleştirmeden önce inceledim (code review) ve bir sonraki faza
  benim onayımla geçildi.
- Mimari ve tasarımda yön verdiğim düzenlemeler: bileşen tabanlı yapının ve dosya düzeninin
  baştan şart koşulması; arayüzün sade ama özenli olması; ana işlev bittikten sonra ayrı bir
  güvenlik fazı açılması (yanıt doğrulama, zaman aşımı ve hata sınırı bu fazın çıktısı); bilinen
  eksiklerin kapatılması (Android doğrulaması, favorilerin tazelenmesi, depolama hatası mesajı).
- Her fazın sonunda uygulamayı iOS Simulator'da ve kendi iPhone'umda (iPhone 17 Pro, Expo Go)
  denedim; favorilerin uygulama kapatılıp açıldıktan sonra korunduğunu cihazda doğruladım.

**Çıktıyı nasıl doğruladım**

- Otomatik: her fazda `npm run check` (ESLint, TypeScript strict, 88 test). Testler gerçek
  `case-kit/flights.json` verisiyle ve sözleşmeyi uygulayan sahte servisle çalışıyor.
- Testlerin kendisi: sayfalama testi, ilk yazılan kodda aynı sayfanın iki kez istendiğini
  yakaladı ve kod buna göre düzeltildi. Sırasız yanıt testi için kod kasıtlı bozulup testin
  kırıldığı görüldü.
- Elle: mock servisin `/debug/*` uçlarıyla hata, boş sonuç ve sırasız yanıt senaryoları; iOS ve
  Android'de liste, filtre, detay ve favori akışları.
- Sürüm farkları: Expo SDK 58 ile değişen API'ler (ör. sekme ve stack importları) model
  bilgisinden değil, kurulu paketlerin tip tanımlarından doğrulandı.
