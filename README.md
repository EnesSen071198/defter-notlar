# Noteberry

Telefon öncelikli, minimal not alma uygulaması (PWA). Kurulum ve sunucu gerektirmez, notlar cihazda (IndexedDB) saklanır.

## Özellikler
- Ana sayfa: sabitlenmiş ve son notlar, klasör/etiket çipleri
- Hızlı not: Yazı, Liste, Çizim, Ses kaydı, Sesle yaz (dikte)
- Çizim: kalem, fırça, fosforlu, silgi; renk, kalınlık, opaklık, geri al/yinele, tablet kalemi basıncı, "sadece kalem" modu, tam ekran
- Ses kaydı + Türkçe yazıya dökme (Chrome / Web Speech API)
- Uzun basma menüsü: sabitle, klasöre taşı, renk, sil
- Arama, açık/koyu tema, JSON yedek al / geri yükle
- Çevrimdışı çalışır, ana ekrana eklenebilir

## Dosyalar
- `app.html`: uygulamanın kaynağı (gövde)
- `build.sh`: `app.html` dosyasından PWA başlıklarıyla `index.html` üretir
- `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`: yayınlanan dosyalar

## Telefona kurma
1. Repo ayarlarında **Settings → Pages → Branch: main / root** seç.
2. `https://enessen071198.github.io/defter-notlar/` adresini telefonda aç.
3. Android Chrome: menü → **Uygulamayı yükle**. iPhone Safari: Paylaş → **Ana Ekrana Ekle**.

## Ortak alanlar (Firebase)
- Google ile giriş, e-posta ile üye ekleme (Düzenler / Görür), kimin eklediği ve son düzenleyen görünür, anlık eşitleme.
- Güvenlik kuralları: `firestore.rules`. Firebase Console → Firestore → Rules sekmesine yapıştırılıp yayınlanmalı.
- Ortak alanlar sadece `enessen071198.github.io` (ve localhost) üzerinde çalışır.

## Widget, kısayollar ve Google Takvim
- **Android widget:** APK'yı kurduktan sonra ana ekranda boş yere basılı tut → Widget'lar → Noteberry. "Sesle not al", "Yeni liste" ve "Yeni not" düğmeleri var.
- **Kısayollar:** Uygulama simgesine basılı tutunca Sesle yaz / Yeni liste / Yeni not çıkar (`?new=dict|check|text`).
- **Google Takvim:** Hatırlatıcı ekranında "Kur ve Google Takvime ekle". Ayarlar'dan her hatırlatıcıda otomatik açılmasını seçebilirsin.
