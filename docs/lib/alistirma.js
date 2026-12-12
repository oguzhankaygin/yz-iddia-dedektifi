export const alistirmalar = [
  ['Model-X deneme sınavında 80 soruyu yanıtladı.', 'olgu-iddiasi', 'Soru sayısı sınav kaydından kontrol edilebilir.'],
  ['Bence Model-Y’nin arayüzü harika.', 'yorum/görüş', '“Bence” kişisel bir değerlendirmeye işaret eder.'],
  ['Model-X gelecek yıl daha az enerji tüketecek.', 'tahmin', 'Tüketimin gelecekte nasıl değişeceği öne sürülüyor.'],
  ['Bir çalışmaya göre…', 'kaynak-atfi', 'İfade bir çalışmaya gönderme yapıyor.'],
  ['ŞOK! HEMEN PAYLAŞ!', 'duygu-cagrisi', 'Ünlemler ve paylaşma çağrısı tepki uyandırmaya çalışıyor.'],
  ['Model-Y iki denemede 50 örneği sınıflandırdı.', 'olgu-iddiasi', 'Deneme ve örnek sayıları kayıtlardan kontrol edilebilir.'],
  ['Model-X yakında çevirileri kısaltacak.', 'tahmin', '“Yakında” geleceğe işaret ediyor.'],
  ['Model-Y’nin sesi inanılmaz.', 'yorum/görüş', '“İnanılmaz” öznel bir değerlendirme.'],
  ['Kurgusal Araştırma Ekibi’nin açıkladığına göre…', 'kaynak-atfi', 'İfade bilginin kime dayandırıldığını söylüyor.'],
  ['HERKES KONUŞUYOR!', 'duygu-cagrisi', 'Büyük harf ve ünlem, dikkati çekmeye çalışıyor.']
];

export function puanla(yanitlar) {
  return alistirmalar.reduce((puan, [, sinif], i) => puan + Number(yanitlar[i] === sinif), 0);
}
