// Bir iddia parçasından birincil kaynak aramak için kısa sorgu ve arama bağlantıları üretir.
// Bağlantılar yalnızca öğrenci tıklarsa açılır; araç kendisi hiçbir siteye istek göndermez.
export const SORGU_SINIRI = 120;
const EN_COK_SOZCUK = 8;

const durakSozcukler = new Set(('ve veya ile ama fakat ancak çünkü gibi için kadar göre daha çok en bu şu o bir iki her hiç '
  + 'ne de da mi mı mu mü ki ise olan olarak oldu olduğu olduğunu artık kesinlikle bence bana sonra önce şimdi yeni '
  + 'şok flaş son dakika inanamayacaksınız mutlaka izleyin okuyun paylaşın paylaş herkese gönder yayalım duyulsun '
  + 'herkes tüm hiçbir uzmanlar açıkladı bilim insanları araştırmaya araştırmalar gösteriyor çalışmaya çalışmasına '
  + 'çıktı geçti etti yaptı bitti').split(' '));

const ekler = /['’](?:\p{L}{1,6})$/u;

export function aramaSorgusu(metin) {
  if (typeof metin !== 'string') return '';
  const sozcukler = metin.normalize('NFC').match(/%\s?\d+(?:[.,]\d+)?|[\p{L}\d][\p{L}\d.\-–'’]*/gu) ?? [];
  const secilen = [];
  const gorulen = new Set();
  for (let sozcuk of sozcukler) {
    sozcuk = sozcuk.replace(/[.\-–]+$/u, '').replace(ekler, '').replace(/\s/gu, '');
    const kucuk = sozcuk.toLocaleLowerCase('tr');
    if (!sozcuk || durakSozcukler.has(kucuk) || gorulen.has(kucuk)) continue;
    const anlamli = /\d/u.test(sozcuk) || /^\p{Lu}/u.test(sozcuk) || [...sozcuk].length >= 4;
    if (!anlamli) continue;
    if ([...secilen, sozcuk].join(' ').length > SORGU_SINIRI) break;
    gorulen.add(kucuk);
    secilen.push(sozcuk);
    if (secilen.length === EN_COK_SOZCUK) break;
  }
  return secilen.join(' ');
}

export const aramaKaynaklari = [
  ['Google Akademik', 'makale ve atıflar', sorgu => `https://scholar.google.com/scholar?hl=tr&q=${encodeURIComponent(sorgu)}`],
  ['arXiv', 'ön baskılar', sorgu => `https://arxiv.org/search/?searchtype=all&query=${encodeURIComponent(sorgu)}`],
  ['DergiPark', 'Türkçe hakemli dergiler', sorgu => `https://dergipark.org.tr/tr/search?q=${encodeURIComponent(sorgu)}`],
  ['Doğrulama platformları', 'teyit.org ve Doğruluk Payı', sorgu => `https://www.google.com/search?q=${encodeURIComponent(`(site:teyit.org OR site:dogrulukpayi.com) ${sorgu}`)}`],
  ['Google Fact Check', 'uluslararası doğrulamalar', sorgu => `https://toolbox.google.com/factcheck/explorer/search/${encodeURIComponent(sorgu)};hl=tr`]
];

export function aramaBaglantilari(sorgu) {
  const temiz = typeof sorgu === 'string'
    ? [...sorgu.replace(/\s+/gu, ' ').trim()].slice(0, SORGU_SINIRI).join('').toWellFormed().trim() : '';
  if (!temiz) return [];
  return aramaKaynaklari.map(([ad, aciklama, url]) => ({ ad, aciklama, url: url(temiz) }));
}
