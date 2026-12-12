export const siniflar = {
  'olgu-iddiasi': 'Olgu iddiası',
  tahmin: 'Tahmin',
  'yorum/görüş': 'Yorum / görüş',
  'kaynak-atfi': 'Kaynak atfı',
  'duygu-cagrisi': 'Duygu çağrısı',
  belirsiz: 'Sınıf belirlenemedi'
};

const atif = /araştırmaya göre|araştırmalar gösteriyor|bilim insanları|uzmanlar açıkladı|bir çalışma|açıkladığına göre|çalışmasına göre|raporuna göre|çalışmaya göre/u;
const sosyalKanit = /(?<!\p{L})herkes (?:bunu )?konuşuyor(?!\p{L})/gu;
// Tık tuzağı açılışları da çağrıdır; yalnızca başka sınıf bulunamazsa ana sınıf olur.
const cagri = /(?<!\p{L})(?:şok|son dakika|flaş|inanamayacaksınız|mutlaka (?:izleyin|okuyun)|paylaşın|paylaş(?=\s{0,8}!)|herkese gönder|rt|yayalım|duyulsun|herkes (?:bunu )?konuşuyor)(?!\p{L})/u;
const yorum = /(?<!\p{L})(?:bence|bana göre|devrim|inanılmaz|korkunç|harika|muhteşem|felaket|şaşkın)(?!\p{L})/u;
const olay = /(?<!\p{L})\p{L}{1,32}(?:madı|medi|dı|di|du|dü|tı|ti|tu|tü|mış|miş|muş|müş|iyor|ıyor|uyor|üyor)(?:lar|ler|m|n|k)?(?!\p{L})/gu;
const olayDisi = new Set(['şimdi', 'kendi', 'yedi', 'ordu', 'altı', 'madı', 'medi', 'adı', 'modu', 'kodu', 'şartı', 'kanıtı', 'akademi', 'verim', 'artık', 'kaydı', 'matematik']);
const gelecek = /(?<!\p{L})\p{L}{1,32}(?:ecek|acak)(?:lar|ler|tır|tir)?(?!\p{L})/gu;
const gelecekIsimleri = new Set(['gelecek', 'yiyecek', 'içecek', 'giyecek', 'oyuncak', 'ancak']);
const olcu = /m\.\s{0,4}[ös]\.\s{0,8}\d{1,4}|%\s{0,8}\d{1,12}(?:[.,]\d{1,12})?|(?<![\p{L}\d-])\d{1,12}(?:[.,]\d{1,12})?/u;
const tarih = /(?<![\d.,])(?:\d{1,2}[./-]\d{1,2}[./-])?(?:1\d{3}|2\d{3})(?!\d|[.,]\d)/u;
const sure = /(?<!\p{L})(?:önümüzdeki\s+)?(?:\d{1,4}|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|yüz)(?:[ \t]+(?:bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz))?\s+(?:yıl|sene|ay|hafta|gün)\s+(?:içinde|sonra)|(?:gelecek|önümüzdeki)\s+(?:yıl|sene|ay|hafta|gün)/u;

const maskele = ifade => ' '.repeat(ifade.length);
const akademikAtif = /\([12]\d{3}[a-z]?\)/gu;

function kanit(metin, kucuk, desen) {
  const eslesme = desen.exec(kucuk);
  return eslesme ? metin.slice(eslesme.index, eslesme.index + eslesme[0].length) : '';
}

function siniflandir(metin) {
  const kucuk = metin.toLocaleLowerCase('tr');
  const kaynak = kanit(metin, kucuk, atif);
  const davet = kanit(metin, kucuk, cagri);
  const gorus = kanit(metin, kucuk, yorum);
  const nitelikler = [];
  if (kaynak) nitelikler.push('kaynak-atfi');
  if (davet) nitelikler.push('duygu-cagrisi');

  const olayMetni = kucuk.replace(sosyalKanit, maskele).replace(atif, maskele);
  let bildirim = '';
  for (const eslesme of olayMetni.matchAll(olay)) {
    if (olayDisi.has(eslesme[0])) continue;
    bildirim = metin.slice(eslesme.index, eslesme.index + eslesme[0].length);
  }
  let tahmin = '';
  for (const eslesme of kucuk.matchAll(gelecek)) {
    if (gelecekIsimleri.has(eslesme[0])) continue;
    tahmin = metin.slice(eslesme.index, eslesme.index + eslesme[0].length);
    break;
  }
  tahmin ||= kanit(metin, kucuk, /(?<!\p{L})(?:yakında|gelecekte|muhtemelen)(?!\p{L})/u);
  const sayi = kanit(metin, kucuk.replace(akademikAtif, maskele), olcu);
  for (const [sinif, kanit] of [
    ['olgu-iddiasi', bildirim], ['tahmin', tahmin], ['olgu-iddiasi', sayi],
    ['yorum/görüş', gorus], ['kaynak-atfi', kaynak], ['duygu-cagrisi', davet]
  ]) {
    if (kanit) return { sinif, kanit, nitelikler };
  }
  return { sinif: 'belirsiz', kanit: '', nitelikler };
}

function* cumleler(metin) {
  const bolumler = metin.split(/([!?…]+[”"»)]*|\.(?=[”"»)]*\s*(?:[“"«(]?\p{Lu}|$))[”"»)]*|;|\r?\n[^\S\r\n]*\r?\n)/u);
  let biriken = '';
  let paragraf = 0;
  for (let i = 0; i < bolumler.length; i += 2) {
    const son = bolumler[i + 1] ?? '';
    biriken += bolumler[i];
    if (son.startsWith('.') && /(?:^|[^\p{L}])(?:M|M\.\s?[ÖS]|Dr|Prof|Doç|vd)$/iu.test(biriken)) {
      biriken += son;
      if (i + 2 < bolumler.length) continue;
    }
    const parca = (biriken + (/^[.!?…]/u.test(son) ? son : '')).trim();
    if (/\p{L}/u.test(parca)) yield { metin: parca, paragraf };
    if (/^\r?\n/u.test(son)) paragraf++;
    biriken = '';
  }
}

export function iddiaAyristir(metin) {
  return Array.from(cumleler(metin), ({ metin }, index) =>
    ({ id: index + 1, metin, ...siniflandir(metin) }));
}

const insan = /(?<!\p{L})(?:(?:insan(?:lar)?dan|insana göre|(?:doktor|hekim|radyolog|uzman|yazılımcı|mühendis|avukat|öğretmen|öğrenci|araştırmacı|çalışan|yetişkin|çocuk|kadın|erkek|oyuncu|hemşire|pilot|cerrah)(?:lar|ler)(?:dan|den|tan|ten))\s+daha\s+(?:iyi|başarılı|zeki|hızlı|doğru)|uzman seviyesinde|insan düzeyinde|insan(?:lar)?ı\s+(?:geçti|geride bıraktı))(?!\p{L})/u;
const yuzdeBaglami = /(?<![\p{L}\d])\d{1,12}(?:\.\d{3}){0,4}\s+(?:mamografi|görüntü|örnek|katılımcı|hasta|vaka|öğrenci|kişi|kayıt|belge|denek)\p{L}*|(?<!\p{L})(?:dergi\p{L}*|hakemli|teknik rapor\p{L}*|mmlu|imagenet|cifar|mn[iı]st|gsm8k)(?!\p{L})|[“"'][^\n“”"']{1,70}[”"']\s+veri seti/u;
const adliVeriSeti = /(?<![\p{L}\d])(?:[\p{Lu}\d]{2,}|[\p{Lu}][\p{Ll}\d]+[\p{Lu}\d][\p{L}\d]*)(?:[-_]\d+)?\s+veri seti/u;
const kaynakBelli = /https?:\/\/\S|üniversitesi|doi:|dergisinde|\p{L}['’](?:in|ın|un|ün|nin|nın|nun|nün)\s+açıkladığına göre/u;
const siralama = /(?<!\p{L})ilk\s+%\s{0,8}\d{1,12}(?:[.,]\d{1,12})?/gu;

const kurallar = [
  ['belirsiz-kaynak', 'dikkat', 'Kaynağın adı veya bağlantısı belirtilmemiş.', /uzmanlar|bilim insanları|araştırmalar gösteriyor|araştırmaya göre|bir çalışma|çalışmaya göre|açıkladığına göre/u],
  ['baglamsiz-yuzde', 'dikkat', 'Yüzdenin hangi veri, ölçüt ve karşılaştırmaya dayandığını araştır.', /%\s{0,8}\d{1,12}(?:[.,]\d{1,12})?(?:\s+(?:doğruluk|başarı|duyarlılık))?|\byüzde\s+\d{1,12}/u],
  ['insan-karsilastirmasi', 'dikkat', 'Hangi insanların hangi görevde ve koşullarda karşılaştırıldığını araştır.', insan],
  ['kesinlik-dili', 'dikkat', 'Kesinlik ifadesinin dayandığı kanıtı ve belirsizlikleri ara.', /(?<!\p{L})(?:artık|kesinlikle|kanıtlandı|bitti|asla|%100)(?![\p{L}\d]|[.,]\d)/u],
  ['mutlak-genelleme', 'dikkat', 'İfadenin kapsadığı grubu ve olası istisnaları belirle.', /(?<!\p{L})(?:tüm|hiçbir|herkes)(?!\p{L})/u],
  ['benchmark-sinav', 'bilgi', 'Sınavı, deneme sayısını ve soruların eğitim verisinde bulunup bulunmadığını kontrol et.', /benchmark|kıyaslama testi|sınav[ıi]?|olimpiyat[ıi]?/u],
  ['on-baski', 'bilgi', 'Çalışmanın güncel sürümünü ve hakem değerlendirmesi durumunu kontrol et.', /arxiv|ön baskı|preprint|hakemsiz/u],
  ['tek-anekdot', 'bilgi', 'Bu deneyimin başka örneklerde tekrarlanıp tekrarlanmadığını araştır.', /(?<!\p{L})(?:denedim|kullandım ve|bir arkadaşım|bir kullanıcı|bende işe yaradı)(?!\p{L})/u]
];

export function isaretler(metin, parcalar = iddiaAyristir(metin)) {
  const sonuc = [];
  const ekle = (kod, siddet, aciklama, kanit, parcaId) => {
    if (kanit) sonuc.push({ kod, siddet, aciklama, kanit: kanit.slice(0, 100), parcaId });
  };
  const konumlar = Array.from(cumleler(metin));
  let oncekiBaglam = false;
  for (const [index, parca] of parcalar.entries()) {
    const { id, metin: ifade } = parca;
    const kucuk = ifade.toLocaleLowerCase('tr');
    const baglam = yuzdeBaglami.test(kucuk) || adliVeriSeti.test(ifade);
    const ayniParagraf = index > 0 && konumlar[index - 1]?.paragraf === konumlar[index]?.paragraf;
    for (const [kod, siddet, aciklama, desen] of kurallar) {
      let aranacak = kucuk;
      if (kod === 'belirsiz-kaynak' && kaynakBelli.test(kucuk)) continue;
      if (kod === 'baglamsiz-yuzde') {
        if (baglam || (ayniParagraf && oncekiBaglam)) continue;
        aranacak = kucuk.replace(siralama, maskele);
      }
      if (kod === 'mutlak-genelleme') aranacak = kucuk.replace(sosyalKanit, maskele);
      ekle(kod, siddet, aciklama, kanit(ifade, aranacak, desen), id);
    }
    oncekiBaglam = baglam;
    if (parca.sinif !== 'tahmin') continue;
    const yil = kanit(ifade, kucuk.replace(akademikAtif, maskele), tarih);
    const sureIpucu = kanit(ifade, kucuk, sure);
    if (!yil && !sureIpucu) {
      ekle('tarihsiz-tahmin', 'bilgi', 'Tahminin ne zaman sınanabileceğini belirle.', parca.kanit, id);
    } else {
      ekle('uzun-vadeli-tahmin', 'bilgi', 'Uzun vadeli tahminin varsayımlarını ve ara hedeflerini incele.', sureIpucu || yil, id);
    }
  }
  const baslik = parcalar[0]?.metin.slice(0, 240) ?? '';
  const harfler = baslik.match(/\p{L}/gu) ?? [];
  const buyukler = baslik.match(/\p{Lu}/gu) ?? [];
  const abarti = (harfler.length >= 6 && buyukler.length / harfler.length >= 0.75
    ? baslik.match(/\p{Lu}{2,}/u)?.[0] : '') || baslik.match(/!+|şok/iu)?.[0];
  ekle('abartili-baslik', 'dikkat', 'Başlıktaki vurgunun dayandığı ölçümü ve bağlamı ara.', abarti, parcalar[0]?.id);
  return sonuc;
}

export function dogrulamaSorulari(parcalar, isaretler = []) {
  const parcaKodlari = new Map();
  for (const { kod, parcaId } of isaretler) {
    if (!parcaKodlari.has(parcaId)) parcaKodlari.set(parcaId, new Set());
    parcaKodlari.get(parcaId).add(kod);
  }
  return parcalar.filter(({ sinif }) => sinif === 'olgu-iddiasi' || sinif === 'tahmin').map(parca => {
    const kodlar = parcaKodlari.get(parca.id);
    const sorular = parca.sinif === 'tahmin' ? [
      { soru: 'Tahmin hangi tarihte ve hangi ölçütle sınanabilir?', nereye: 'Tahminin yayımlandığı metinde zaman aralığını ve başarı ölçütünü ara.' },
      { soru: 'Tahmin hangi verilere ve varsayımlara dayanıyor?', nereye: 'Birincil kaynaktaki verileri ve alternatif senaryoları incele.' }
    ] : [
      { soru: 'İddia ilk nerede ve ne zaman yayımlandı?', nereye: 'Model adı ve iddiadaki ifadeyle makale, teknik rapor veya şirket blogunu ara.' },
      { soru: 'Sonuç hangi veri seti, ölçüt ve karşılaştırmayla elde edildi?', nereye: 'Birincil kaynağın yöntem ve sonuç bölümlerine bak.' },
      { soru: 'Çalışma hakemli mi ve sonuç bağımsız olarak tekrarlandı mı?', nereye: 'Dergi kaydını, güncel sürümü ve bağımsız tekrar çalışmalarını ara.' }
    ];
    if (kodlar?.has('belirsiz-kaynak')) {
      sorular.push({ soru: 'Hangi çalışma kastediliyor, kim yayımladı ve nerede bulunabilir?', nereye: 'Çalışmanın başlığını, yazarlarını ve özgün yayın kaydını ara.' });
    }
    if (kodlar?.has('benchmark-sinav')) {
      sorular.push({ soru: 'Hangi sınav kullanıldı, kaç deneme yapıldı ve sorular eğitim verisinde var mıydı?', nereye: 'Sınav protokolüne ve veri sızıntısı incelemelerine bak.' });
    }
    if (kodlar?.has('insan-karsilastirmasi')) {
      sorular.push({ soru: 'Hangi insanlar, hangi görevde ve aynı koşullarda mı karşılaştırıldı?', nereye: 'Deney protokolünü ve karşılaştırma grubunun tanımını incele.' });
    }
    return { parcaId: parca.id, sorular };
  });
}
