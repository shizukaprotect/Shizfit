# Güvenlik

Açığı herkese açık bir issue olarak yazma. Depodaki **Security > Report a vulnerability** düğmesini kullan.

## Nasıl korunuyor?

- İnternet izni yoktur; kayıtlar telefondan çıkmaz.
- Health Connect'e yalnızca kullanıcı açarsa ve izin verirse yazılır. Yalnızca yazma izni istenir, sağlık verisi okunmaz.
- Yalnızca uygulamanın içindeki sayfa açılır. Başka adrese geçiş kapalıdır, telefon köprüsü yalnızca o sayfaya cevap verir.
- Sayfa, dışarıdan kod veya veri yüklemeyi engelleyen içerik güvenlik politikasıyla paketlenir.
- Android yedeğine kayıt kopyalanmaz (`allowBackup="false"`).

## İmza anahtarı

Bir kez, kendi bilgisayarında ya da telefonda Termux ile (önce `pkg install openjdk-17`):

```
keytool -genkeypair -v -keystore shizfit.keystore -alias shizfit -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 shizfit.keystore
```

Depoda **Settings > Secrets and variables > Actions** altına iki gizli değer ekle: `KEYSTORE_BASE64` (ikinci komutun çıktısı) ve `KEYSTORE_PASSWORD`.
Anahtar dosyasını ve parolayı yedekle, depoya koyma. Kaybedersen eski kurulumlar güncellenemez.
