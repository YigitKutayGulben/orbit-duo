# Orbit Duo 2027

**[Çekilişi Netlify’da aç ↗](https://orbit-duo-oajt.netlify.app/)**

Tek HTML dosyasında çalışan Türkçe ve İngilizce ödül çekilişi. Çarkıfelek her turda bir ödül verir. 3D misket yarışı ödülleri tek yarışta finiş sırasına göre dağıtır.

## Başlangıç

1. Yukarıdaki bağlantıdan uygulamayı açın. Çevrimdışı kullanım için [index.html](./index.html) dosyasını GitHub üzerinden **Download raw file** seçeneğiyle indirip Chrome veya Edge ile açın. 3D mod için WebGL 2 gerekir.
2. Denemek için **Çark demosu** veya **Misket demosu** seçin. Her iki demoda da 200 örnek isim bulunur.
3. Gerçek çekilişte ödülleri ve uygun katılımcıları ayrı kutulara birer satır halinde yapıştırın. Aynı ödül tekrarlanabilir. Adaşlara ayırt edici bir kod ekleyin.
4. Çekilişten sonra CSV ile kazananları, JSON yedeğiyle tüm çekilişi kaydedin.

## Çekiliş kuralları

- En fazla 500 kişi katılabilir. Ödül sayısı katılımcı sayısını aşamaz. Her kişi en fazla bir kez kazanır.
- Çarkta seçilen ödül için kalan isimler arasından tarayıcının Web Crypto API’siyle bir kazanan seçilir. Animasyon kayıtlı sonucu gösterir. Tek kişi ve tek ödül kaldığında eşleşme otomatik tamamlanır.
- Misket yarışında başlangıç yerleri rastgele karıştırılır. İlk ödülü birinci, ikinci ödülü ikinci alır. Listeyi istediğiniz ödül sırasına göre hazırlayın.
- Sunum ekranı katılımcı sayısını ve kişi numaralarını göstermez. Çarkın dilimleri isimsizdir. Kazananın adı çark durunca görünür. Kalan isimleri görmek için **Katılımcılar** düğmesine basın. Misket yarışında isimler yarış listesinde görünür.

## Veriler

İsimler ve sonuçlar tarayıcıda yerel olarak saklanır. Dosya yolunu veya tarayıcıyı değiştirmeden önce **Yedek indir** ile bir kopya alın. Yeni dosyayı açıp **Yedeği yükle** ile devam edebilirsiniz. JSON yedekleri katılımcı listesini içerir. Yedekleri ve CSV dosyalarını özel tutun.

## Geliştirme

Kaynaklar `src/` altında, kullanıma hazır çevrimdışı uygulama `index.html` dosyasındadır. Node.js 22 ile ek paket yüklemeden oluşturabilir ve test edebilirsiniz.

```sh
node build.mjs
node build.mjs --check
node tests/four.cjs
node tests/prizes.cjs
node tests/race.cjs
```

Testler dört kişilik tüm ödül ve kazanan sıralamalarını, az ödüllü çekilişleri ve aynı başlangıç verisiyle 200 misketin finiş sırasının yeniden üretilebildiğini kontrol eder.

3D görüntüleme için kullanılan Three.js kütüphanesinin MIT lisansı [paketin başında](./src/vendor/three.js) ve dağıtılan HTML dosyasında yer alır.
