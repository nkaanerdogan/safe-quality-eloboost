# Safe&Quality – League of Legends Elo Boost Web Sitesi

- **Canlı Site Adresi:** https://nkaanerdogan.github.io/safe-quality-eloboost/
- **GitHub Deposu:** https://github.com/nkaanerdogan/safe-quality-eloboost
- **Öğrenci:** Nazmi Kaan Erdoğan – 221401038
- **Ders:** CEN303 Web Mobil Programlama – Final Projesi

> **Not:** Bu site eğitim amaçlı bir demodur. Siparişler ve formlar gerçekte bir yere gönderilmez; fiyatlar, istatistikler ve hizmetler kurgusaldır.

---

## 1. Projenin Amacı
**Safe&Quality**, League of Legends oyuncularına yönelik Elo Boost ve Koçluk hizmetlerini tanıtan kurgusal bir platformdur. Hiçbir çerçeve veya kütüphane (Bootstrap, Tailwind, jQuery vb.) kullanılmadan yalnızca **HTML5, CSS3 ve Vanilla JavaScript** ile hazırlanmış çok sayfalı, duyarlı ve etkileşimli bir sitedir. Yalnızca Google Fonts (Inter, Rajdhani) kullanılmıştır.

## 2. Klasör Yapısı
```
index.html  services.html  contact.html  data.json  README.md
css/style.css
js/app.js            (tüm site mantığı)
js/fallback-data.js  (data.json okunamazsa kullanılan yedek veri)
img/                 (hizmet görselleri, favicon.svg, screenshots/)
```

## 3. Sayfaların Kısa Açıklaması
1. **`index.html` – Ana Sayfa:** Tanıtım (hero) alanı, güven istatistikleri, `data.json`'dan dinamik yüklenen öne çıkan 3 hizmet ve "Nasıl Çalışır?" adımları.
2. **`services.html` – Hizmetlerimiz & Sipariş Hesaplayıcı:** Tüm paketler; arama, kategori filtresi, favorilere ekleme ve mevcut/hedef lige göre canlı fiyat hesaplayan sipariş taslağı formu.
3. **`contact.html` – İletişim & Booster Başvurusu:** İletişim bilgileri, booster şartları ve JavaScript doğrulamalı başvuru/mesaj formu.

## 4. Gereksinimlerin Karşılandığı Yerler

| Gereksinim | Dosya | Satır | Açıklama |
| :--- | :--- | :--- | :--- |
| En az 3 sayfa + ortak menü | `index.html`, `services.html`, `contact.html` | `index.html` 15–29 | Üç sayfada aynı `<header>` ve `<nav>` |
| Anlamsal etiketler | `index.html` | 15 `header`, 17 `nav`, 32 `main`, 33 `section`, 52 `article`, 118 `footer` | Diğer sayfalarda da aynı yapı |
| Meta viewport | her HTML dosyası | 5 | `width=device-width, initial-scale=1.0` |
| Doğrulama nitelikli form | `contact.html` | 65 (form), 68 `required minlength`, 74 `type="email" required`, 95 `minlength="20"` | Sipariş formu: `services.html` 75–141 |
| Anlamlı `alt` metni | `index.html` 45; `data.json` (`imageAlt`); `js/app.js` 256 | | Kartlardaki görseller JSON'daki `imageAlt` ile |
| Tek harici CSS, `:root` değişkenleri | `css/style.css` | 6 | Koyu/açık tema değişkenleri; HTML'de satır içi stil yok |
| Flexbox | `css/style.css` | 56, 138, 155 | Header, menü, filtre çubuğu, kart altlığı |
| CSS Grid | `css/style.css` | 327, 381, 408, 536, 679 | Hero, istatistikler, adımlar, hizmet kartları, iki sütunlu form |
| En az iki kırılma noktası | `css/style.css` | 863 (≤1024px tablet), 879 (≤768px telefon) | Masaüstü varsayılan düzendir |
| Mobilde açılıp kapanan menü | `css/style.css` 879–912; `js/app.js` 83–134 | | Hamburger butonu, `aria-expanded`, Esc ile kapanma |
| `transition` / animasyon | `css/style.css` | 58, 143, 164 (transition); 302, 313 (`@keyframes`) | Hero giriş animasyonu, yükleniyor döngüsü, kart/buton geçişleri |
| `:hover` ve `:focus` | `css/style.css` | 118–124 (`:focus`); 167, 191, 271, 284 (`:hover`) | |
| Harici JS, satır içi olay yok | `js/app.js` | 698 | HTML'de `onclick` vb. yoktur |
| `addEventListener` ile ≥3 olay | `js/app.js` | 75 `click`, 391 `input`, 515 `change`, 538 ve 616 `submit`, 125 `keydown` | |
| `createElement` ile dinamik içerik | `js/app.js` | 247–334 | `data.json` verisinden hizmet kartları |
| Arama / filtreleme | `js/app.js` | 336–383 (süzme), 386–409 (olaylar) | Metin araması, kategori ve "Favorilerim" |
| `classList` ile görünüm değişimi | `js/app.js` | 76 (tema), 114 (menü) | `light-theme`, `active` |
| `fetch` + `async/await` | `js/app.js` | 175–222 | `data.json` okunur |
| Yükleniyor / hata durumu | `index.html` 78–81, `services.html` 56–59; `js/app.js` 193–222 | | Spinner ve hata mesajı ekranda gösterilir |
| `localStorage` | `js/app.js` | 39–52 (güvenli yardımcılar), 77 (tema), 156 (favoriler), 482 (sipariş taslağı) | Tema, favoriler, sipariş taslağı |
| JS form doğrulama + geri bildirim | `js/app.js` | 538–588 (sipariş), 616–690 (iletişim) | `preventDefault`, alan yanında hata, başarı kutusu |
| Güvenli kodlama | `js/app.js` | tüm dosya | Kullanıcı girdisi yalnızca `textContent` ile yazılır, `innerHTML` kullanılmaz; API anahtarı yoktur |
| Kod yönetimi | GitHub deposu | | Anlamlı commit mesajları, `css/` `js/` `img/` klasörleri |

## 5. Kullanılan Veri Kaynağı / API
- API anahtarı gerektiren hiçbir servis kullanılmamıştır. Veri, projedeki **`data.json`** dosyasından `fetch` ile okunur.
- **Yerelde çalıştırma:** `fetch` yerel dosyayı doğrudan açınca çalışmayabilir; VS Code **Live Server** ile açın.
- **Yedek yol:** `index.html` çift tıklayıp açılırsa (`file://`) `data.json` okunamaz. Bu durumda ekranda hata bildirimi gösterilir ve `js/fallback-data.js` içindeki aynı veri ile site yine de çalışır.

## 6. Ekran Görüntüleri

| Sayfa | Masaüstü | Telefon |
| :--- | :--- | :--- |
| Ana Sayfa | ![Ana sayfa masaüstü](img/screenshots/index-masaustu.png) | ![Ana sayfa telefon](img/screenshots/index-telefon.png) |
| Hizmetler | ![Hizmetler masaüstü](img/screenshots/services-masaustu.png) | ![Hizmetler telefon](img/screenshots/services-telefon.png) |
| İletişim | ![İletişim masaüstü](img/screenshots/contact-masaustu.png) | ![İletişim telefon](img/screenshots/contact-telefon.png) |

Mobil menü (açık): ![Mobil menü](img/screenshots/menu-acik-telefon.png)

## 7. Yapay Zekâ Kullanım Beyanı
- **Gemini:** İlk tek sayfalık HTML taslağının 3 sayfaya ayrılmasında, `css/style.css` ve `js/app.js` mimarisinin kurgulanmasında, `data.json` yapısında ve `localStorage` / form doğrulama fonksiyonlarının yazımında kod üretici olarak kullanıldı.
- **Claude (Anthropic, Claude Code):** Projenin şartnameye göre denetiminde (Playwright ile tarayıcı testleri), `localStorage` erişiminin `try/catch` ile güvenli hale getirilmesinde, `file://` için yedek veri mekanizmasında (`js/fallback-data.js`), hero görselinin çakışma hatasının giderilmesinde, üç yeni hizmet görselinin, favicon'un, `meta description`'ın ve demo uyarısının eklenmesinde, buton kontrastının iyileştirilmesinde, ekran görüntülerinin alınmasında ve bu README'nin güncellenmesinde yararlanıldı.
- Üretilen tüm kodlar öğrenci tarafından incelenmiş ve projeye entegre edilmiştir.
