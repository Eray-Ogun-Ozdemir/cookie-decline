<div align="center">

<img src="public/icons/icon-128.png" alt="Cookie Decline logosu" width="112" height="112">

# Cookie Decline

**İsteğe bağlı çerezlere hayır de. Gezinmeye devam et.**

[![CI](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/actions/workflows/ci.yml/badge.svg)](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/license-MIT-2f6b4f.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)

[**Canlı önizlemeyi dene**](https://eray-ogun-ozdemir.github.io/cookie-decline/) · [Kurulum](#chromea-kurulum) · [Site bildir](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/issues/new?template=site-not-supported.yml) · [English](README.md)

</div>

Cookie Decline, desteklenen çerez onay pencerelerini otomatik olarak reddeden, tanınan isteğe bağlı izin ayarlarını kapatan ve web sitelerinin bildirim izni pencerelerini erteleyen bir Chrome eklentisidir. Tamamen tarayıcında çalışır: sunucu, telemetri ya da takip yoktur.

Açılır pencere de çerez pencerelerinin tanınması da **İngilizce, Almanca, Türkçe, Fransızca, İspanyolca, İtalyanca, Felemenkçe ve Lehçe** dillerini destekler.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/popup-dark.png">
    <img src="docs/images/popup.png" alt="Otomatik reddetme anahtarı açık Cookie Decline penceresi" width="300">
  </picture>
</p>

## Özellikler

- Çerez onay arayüzü içindeki **Tümünü reddet**, **Reject all**, **Alle ablehnen** gibi seçeneklere tıklar. Reddet düğmesi olmayan sitelerde **Only allow necessary cookies** veya **Nur erforderliche Cookies zulassen** (Deutsche Bahn) gibi yalnızca gerekli çerezlere izin veren seçenek ret sayılır.
- Desteklenen **Seçenekleri yönetin** ekranlarını açar, tanınan reklam, analiz ve meşru menfaat ayarlarını kapatır ve zorunlu çerezlere dokunmadan seçimi kaydeder.
- Google Funding Choices onay kontrollerini destekler.
- Bildirim izni pencerelerini **Daha Sonra**, **Not now** veya **Jetzt nicht** ile kapatır (Netmera dahil).
- Sayfa yüklendikten sonra beliren pencereleri de yakalar ve eşleşen HTTP/HTTPS çerçevelerinde çalışır.
- Yaygın onay platformlarını yapısından tanır: OneTrust, Cookiebot, Didomi, Usercentrics, Osano, Google Funding Choices, Quantcast, Sourcepoint, TrustArc, CookieYes, Complianz, iubenda, Borlabs ve HubSpot. "Kabul et ya da abone ol" sayfalarında kararı sana bırakır.
- Usercentrics gibi platformların kullandığı açık Shadow DOM içinde de çalışır.
- Kaç isteği reddettiğini gösterir: açık sayfa için araç çubuğundaki simgede bir rozet, açılır pencerede de bu sayfadaki ve toplam sayı.
- Açılır pencere de aynı 8 dilde, Chrome'un diline göre görünür; sistem karanlık temadaysa karanlık temaya geçer.
- Tüm siteler için ve yalnızca açık olan site için ayrı durdurma/sürdürme anahtarları, kurulumsuz önizleme ve otomatik tarayıcı testleri içerir.

## Chrome'a kurulum

[Releases](https://github.com/Eray-Ogun-Ozdemir/cookie-decline/releases) sayfasından son `cookie-decline-vX.Y.Z.zip` dosyasını indirip aç ya da kendin derle:

```sh
npm ci
npm run build
```

1. Chrome'da `chrome://extensions` adresini aç.
2. **Geliştirici modu**nu etkinleştir.
3. **Paketlenmemiş öğe yükle**'ye tıkla ve açtığın klasörü ya da projedeki **dist** klasörünü seç.
4. **Cookie Decline**'ı araç çubuğuna sabitle ve açık sekmeleri yenile.

## Geliştirme

Gereksinimler: **Node.js 22.22+** (22 LTS veya 24 LTS) ve npm.

| Komut | Açıklama |
| --- | --- |
| `npm run check` | Tip kontrolü, testler ve derleme. |
| `npm run dev` | TypeScript değişikliklerini izleyip yeniden derler. |
| `npm test` | Kural ve yaşam döngüsü testleri. |
| `npm run test:browser` | Eklentiyi ayrı bir Chromium profilinde test eder. |
| `npm run preview` | Kurulumsuz önizleme (port 4174). |
| `npm run demo` | Kurulu eklenti için demo sayfası (port 4173). |
| `npm run build:site` | Önizlemeyi statik site olarak `site` klasörüne derler. |

Yeni bir çerez arayüzü ya da dil eklemek için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bak.

## Gizlilik

- `storage` izni yalnızca açık/kapalı tercihini, duraklattığın sitelerin adlarını ve reddedilen isteklerin sayısını cihazında saklar. Siteyi sürdürdüğünde adı silinir. Açık sayfanın sayısı sekme başka bir sayfaya geçene ya da kapanana kadar tutulur; toplamda yalnızca bir sayı vardır, nereden geldiği saklanmaz.
- Eklentinin sunucusu, hesabı, telemetrisi ya da dışarıya veri gönderimi yoktur.
- Gezinme geçmişi ve sayfa içeriği kaydedilmez ya da gönderilmez.

## Sınırlamalar

- Yalnızca tanınan etiketler, bağlamlar ve kontroller desteklenir. Açık shadow root'lar desteklenir; kapalı (`closed`) shadow root'lara eklentiler erişemez.
- Bağlantılara yalnızca sayfada kalıyorlarsa basılır: `href` yoksa, `#…` ise ya da `javascript:void(0)` gibi kendi başına hiçbir şey yapmayan bir `javascript:` bağlantısıysa. Başka sayfaya giden ve kendi kodunu çalıştıran `javascript:` bağlantılarına asla basılmaz.
- Anlamı ya da durumu belirsiz bir kontrolle karşılaşıldığında akış durur.
- Eklenti var olan çerezleri silmez ve ağ isteklerini engellemez; sitenin kendi kontrollerini kullanır.

## Lisans

[MIT Lisansı](LICENSE) ile yayımlanmıştır.
