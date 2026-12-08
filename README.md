# Yankı — X ile giriş yapılan canlı sesli sohbet platformu

Spaces tarzı canlı ses odaları + admin paneli. Node.js 22.13+ gerekir (yerleşik SQLite kullanılır).

## Çalıştırma

```
npm install
npm start
```

Tarayıcıda **http://127.0.0.1:3000** adresini aç (localhost değil — X 127.0.0.1 ister, çerez de bu adrese bağlı).
Admin paneli: **http://127.0.0.1:3000/admin**

## Aynı Wi-Fi'deki telefon/bilgisayarlardan test

Mikrofon yalnızca HTTPS'te çalışır. `certs/` klasöründe sertifika varsa sunucu ayrıca **https://<bilgisayar-IP>:3443**
adresinde açılır (adres sunucu başlarken konsola yazılır). Sertifika üretmek (Git Bash):

```
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -keyout certs/key.pem -out certs/cert.pem -subj "/CN=Yanki" -addext "subjectAltName=IP:192.168.1.6"
```

Sertifika kendi imzalı olduğu için cihazlarda uyarı çıkar: Android Chrome'da **Gelişmiş → Devam et**,
iPhone Safari'de **Ayrıntıları göster → bu web sitesini ziyaret et**. Yerel ağda X girişi çalışmaz, demo girişi kullan.

## X ile giriş kurulumu (OAuth 2.0)

X, 1 Aralık 2026'dan sonra oluşturulan uygulamalarda OAuth 1.0a'yı (Consumer Key/Secret) kabul etmiyor. OAuth 2.0 gerekli:

1. developer.x.com → uygulaman → **User authentication settings → Set up**
2. App permissions: **Read** · Type of App: **Web App, Automated App or Bot**
3. Callback URI: `http://127.0.0.1:3000/auth/x/callback` · Website URL: herhangi bir adresin
4. Kaydet → **Keys and tokens** sekmesindeki **OAuth 2.0 Client ID and Client Secret** değerlerini al
5. `.env` dosyasına yaz:
   ```
   X_CLIENT_ID=...
   X_CLIENT_SECRET=...
   ADMIN_USERNAMES=senin_x_kullanici_adin
   ```
6. Sunucuyu yeniden başlat.

Canlıya alırken: `BASE_URL`'i https alan adınla değiştir, Callback URI'yi de ona göre güncelle, `DEMO_LOGIN` satırını sil.

## Özellikler

**Space'ler:** şimdi başlat / ileri tarihe planla · ev sahibi, en fazla 2 ortak sahip, konuşmacılar, dinleyiciler ·
konuşma isteği (el kaldırma) ve onay · konuşmaya davet · sessize alma, dinleyicilere alma, odadan çıkarma ·
konuşanın etrafında halka animasyonu · emoji tepkileri · yorumlar · bağlantı kopyalama / X'te paylaşma ·
küçültülünce alt kısımda mini oynatıcı · ev sahibi ayrılırsa 60 sn bekleme süresi.

**Admin paneli:** anlık istatistikler ve 7 günlük grafik · canlı odaları izleme, katılımcı çıkarma, yayını sonlandırma ·
tüm Space kayıtları (filtre, arama, silme) · kullanıcılar (yasaklama, admin yapma) · site ayarları
(duyuru, Space açma yetkisi, sahne sınırı, yorumlar) · admin işlem kaydı.

## Ses altyapısı hakkında

Ses WebRTC ile eşler arası (mesh) taşınır: her konuşmacı sesini her dinleyiciye doğrudan gönderir.
Küçük ve orta odalarda (yaklaşık 30–50 kişi) iyi çalışır. Yüzlerce dinleyici için LiveKit veya mediasoup gibi bir SFU'ya geçmek gerekir.
Farklı ağlardaki kullanıcılar (mobil veri, kurumsal ağ) için `.env` içinde bir TURN sunucusu tanımla.
Mikrofon yalnızca https veya 127.0.0.1/localhost üzerinde çalışır.
