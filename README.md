# Yapay Zekâ İddia Dedektifi

Öğrenciler için Türkçe bir medya okuryazarlığı aracı. Sosyal medya başlıklarını ve gönderilerini parçalara ayırır, dil ve bağlam işaretlerini gösterir, kaynağa bakarken sorulabilecek sorular üretir. GitHub Pages üzerinde sunucusuz çalışır ve yerel kurallar için LLM çağrısı yapmaz.

## Kullanım

1. Bir başlık veya gönderiyi yapıştırıp **İncele** düğmesine bas. Başlamak için üç kurgusal örnekten birini de seçebilirsin.
2. Her olgu iddiasının doğrulama sorularını izle. Makale, teknik rapor veya modelin geliştiricisinin duyurusu gibi birincil kaynakları ara. Bağlantıyı, kaynağın ne dediğini ve kendi değerlendirmeni ilgili parçaya ekle. Her parçadaki **Kaynak ara** bölümü, iddiadan çıkarılan arama sözcükleriyle Google Akademik, arXiv, DergiPark, doğrulama platformları (teyit.org, Doğruluk Payı) ve Google Fact Check aramalarını açar. Sözcükleri düzenleyebilirsin. Arama yalnızca bağlantıya tıkladığında, sözcükler ilgili siteye gönderilerek yapılır.
3. Raporu kopyala, Markdown dosyası olarak indir veya yazdır.
4. İstersen **Claude’da aç** ile kendi Claude hesabında ayrıntılı inceleme yap. Uzun istemlerde **İstemi kopyala** seçeneğini kullan ve istemi boş sohbete yapıştır. Claude’un JSON yanıtını araca geri yapıştırıp **Yanıtı göster** düğmesine bas.
5. **Alıştırma** alanında 10 kurgusal cümleyi sınıflandırıp anında geri bildirim al.

Taslak, son incelenen iddia, kaynak notları, Claude yanıt taslağı, alıştırma sonuçları ve tema tercihi bu tarayıcının yerel depolamasında tutulur. Yeni bir metni incelemek önceki incelemenin notlarını ve Claude yanıtını değiştirir. **Verilerimi sil** çalışma verilerini bu tarayıcıdan kaldırır. Claude’a gönderilen veriler harici hizmetin kendi koşullarına tabidir.

## İddiayı paylaş

İncelemeden sonra **İddiayı paylaş** düğmesine bas. Tarayıcının paylaşım menüsünü kullan veya kopyalanan bağlantıyı gönder. Pano kullanılamazsa bağlantıyı ekrandaki alandan kopyala. Bağlantıyı açan kişide metin kutuya gelir ve otomatik incelenir.

Bağlantı yalnızca iddia metnini URL’nin sunucuya gönderilmeyen parçasında taşır. Kaynak notları, durum seçimleri ve Claude yanıtı tarayıcıda kalır. En fazla 20.000 karakterlik iddia paylaşılabilir. 8.000 karakteri aşan bağlantıları bazı uygulamalar kesebilir.

## Sınırlamalar

Sınıflandırma Türkçe ifade kalıplarına dayanır ve her parça için bir ana sınıf önerir ve kaynak atfı veya duygu çağrısı gibi nitelikleri ayrıca gösterir. İroni, çok anlamlı ifadeler ve uzun karmaşık cümleler yanlış sınıflandırılabilir. İşaretler araştırma için başlangıç noktasıdır. Kaynak bağlantıları açılıp taranmaz ve araç doğru/yanlış hükmü vermez. Claude çıktısını da asıl metin ve birincil kaynaklarla karşılaştır.

Canlı sürüm: https://oguzhankaygin.github.io/yz-iddia-dedektifi/

## Gerekli bilgiler

- Kullanıcıdan zorunlu bilgi gerekmiyor: araç kural tabanlı çalışır, sunucu ve API anahtarı istemez.
- İsteğe bağlı: öğretmen ya da medya okuryazarlığı uzmanının işaret kurallarını ve kurgusal örnekleri gözden geçirmesi.

- Node.js 22 veya üzeriyle `npm test` çalıştır. Bağımlılık kurulumu gerekmez.
- Yerel önizleme için repo kökünden `python3 -m http.server --directory docs 8000` çalıştırıp `http://localhost:8000` adresini aç.
- GitHub Pages kaynağı olarak yayımlanacak dalın `/docs` dizinini seç. PWA kurulumu ve çevrimdışı çalışma HTTPS veya localhost gerektirir. İlk başarılı ziyaretin ardından site dosyaları önbelleğe alınır.
- Yeni site dosyaları eklendiğinde `docs/sw.js` dosya listesini güncelle ve önbellek sürümünü artır.
- Lisans MIT. Telif sahibi Orkestra katkıcıları.
