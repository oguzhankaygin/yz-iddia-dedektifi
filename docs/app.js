import { iddiaAyristir, isaretler, dogrulamaSorulari, siniflar } from './lib/iddia.js';
import { aramaBaglantilari, aramaSorgusu, SORGU_SINIRI } from './lib/arama.js';
import { durumlar, ozetRapor, eskiNotlariTasi } from './lib/kanit.js';
import { iddiaIstemi, claudeBaglantisi, claudeYaniti } from './lib/claude.js';
import { ornekler } from './lib/ornekler.js';
import { alistirmalar, puanla } from './lib/alistirma.js';
import { BAGLANTI_SINIRI, iddiaKodla, iddiaCoz, paylasimAdresi } from './lib/paylas.js';

const $ = id => document.getElementById(id);
const depoAnahtari = 'yz-iddia-dedektifi';
const sistemTemasi = matchMedia('(prefers-color-scheme: dark)');
let veri = {};
try {
  veri = JSON.parse(localStorage.getItem(depoAnahtari)) || {};
} catch {
  // The session remains usable when storage is blocked.
}
let { taslak = '', metin = '', notlar = {}, claudeMetni = '', yanitlar = [], tema } = veri;
let parcalar = [];
let isaretListesi = [];
let sorular = [];
let istem = '';
let soruNo = 0;

function dugum(tur, metin, sinif) {
  const eleman = document.createElement(tur);
  if (metin !== undefined) eleman.textContent = metin;
  if (sinif) eleman.className = sinif;
  return eleman;
}

function bildir(mesaj) {
  $('durum').textContent = mesaj;
}

function kaydet() {
  try {
    localStorage.setItem(depoAnahtari, JSON.stringify({ taslak, metin, notlar, claudeMetni, yanitlar, tema, parcalamaSurumu: 2 }));
  } catch {
    bildir('Tarayıcı verileri kaydedemedi. Raporu bu oturumda dışa aktarabilirsin.');
  }
}

function temaGoster() {
  const koyu = tema === 'koyu' || (!tema && sistemTemasi.matches);
  document.documentElement.dataset.tema = koyu ? 'koyu' : 'acik';
  $('tema').textContent = koyu ? 'Açık tema' : 'Koyu tema';
}

$('tema').onclick = () => {
  tema = document.documentElement.dataset.tema === 'koyu' ? 'acik' : 'koyu';
  temaGoster();
  kaydet();
};
sistemTemasi.addEventListener('change', temaGoster);
temaGoster();

function sekmeGoster() {
  const alistirmaAcik = location.hash === '#alistirma';
  $('inceleme').hidden = alistirmaAcik;
  $('alistirma').hidden = !alistirmaAcik;
  $('inceleme-sekmesi').removeAttribute('aria-current');
  $('alistirma-sekmesi').removeAttribute('aria-current');
  $(alistirmaAcik ? 'alistirma-sekmesi' : 'inceleme-sekmesi').setAttribute('aria-current', 'page');
}

window.addEventListener('hashchange', sekmeGoster);
sekmeGoster();

function liste(icerikler) {
  const ul = dugum('ul');
  for (const metin of icerikler) ul.append(dugum('li', metin));
  return ul;
}

function kaynakArama(parca) {
  const kutu = dugum('details', undefined, 'arama');
  kutu.append(dugum('summary', 'Kaynak ara'));
  const alan = dugum('input');
  alan.id = `parca-${parca.id}-sorgu`;
  alan.type = 'search';
  alan.maxLength = SORGU_SINIRI;
  alan.value = aramaSorgusu(parca.metin);
  const etiket = dugum('label', 'Arama sözcükleri (düzenleyebilirsin)');
  etiket.htmlFor = alan.id;
  const baglantilar = dugum('ul');
  const guncelle = () => {
    const ogeler = aramaBaglantilari(alan.value);
    baglantilar.replaceChildren(...ogeler.map(({ ad, aciklama, url }) => {
      const li = dugum('li');
      const a = dugum('a', ad);
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      li.append(a, document.createTextNode(` — ${aciklama}`));
      return li;
    }));
    if (!ogeler.length) baglantilar.append(dugum('li', 'Aramak için birkaç sözcük yaz.'));
  };
  alan.addEventListener('input', guncelle);
  guncelle();
  kutu.append(etiket, alan, baglantilar,
    dugum('p', 'Bağlantılar yeni sekmede açılır; arama sözcükleri ilgili siteye gider. Bulduğun birincil kaynağı aşağıya ekle.', 'kanit'));
  return kutu;
}

function kaynakAlanlari(parca) {
  const kutu = dugum('div', undefined, 'notlar');
  const alanlar = [
    ['kaynak', 'Kaynak bağlantısı', 'input'],
    ['not', 'Kaynak ne diyor?', 'textarea'],
    ['durum', 'Kaynağa göre durum', 'select']
  ];
  for (const [anahtar, ad, tur] of alanlar) {
    const alan = dugum(tur);
    alan.id = `parca-${parca.id}-${anahtar}`;
    if (tur === 'input') {
      alan.type = 'url';
      alan.placeholder = 'https://';
      alan.maxLength = 2048;
    }
    if (tur === 'textarea') {
      alan.rows = 3;
      alan.maxLength = 10000;
    }
    if (tur === 'select') {
      for (const [deger, etiket] of [['', 'Durum seç'], ...Object.entries(durumlar)]) {
        const secenek = dugum('option', etiket);
        secenek.value = deger;
        alan.append(secenek);
      }
    }
    alan.value = notlar[parca.id]?.[anahtar] || '';
    alan.addEventListener('input', () => {
      notlar[parca.id] ??= {};
      notlar[parca.id][anahtar] = alan.value;
      kaydet();
    });
    const etiket = dugum('label', ad);
    etiket.htmlFor = alan.id;
    kutu.append(etiket, alan);
  }
  return kutu;
}

function incelemeGoster(odak = false) {
  $('sonuc').hidden = !parcalar.length;
  $('isaretler').replaceChildren();
  $('parcalar').replaceChildren();
  $('rapor-yedek').hidden = true;
  $('paylas-yedek').hidden = true;
  $('paylas-metni').value = '';
  $('paylas-uyari').textContent = '';
  $('istem-yedek').hidden = true;
  $('claude-sonuc').replaceChildren();
  $('claude-metni').value = claudeMetni;
  if (!parcalar.length) return;
  const isaretKutusu = dugum('ul');
  for (const { siddet, kanit, aciklama } of isaretListesi) {
    const satir = dugum('li');
    satir.append(dugum('strong', `${siddet === 'dikkat' ? 'Dikkat' : 'Bilgi'} · ${kanit}`, siddet),
      document.createTextNode(` — ${aciklama}`));
    isaretKutusu.append(satir);
  }
  $('isaretler').append(isaretListesi.length ? isaretKutusu : dugum('p', 'İşaret bulunmadı.'));
  const soruHaritasi = new Map(sorular.map(({ parcaId, sorular }) => [parcaId, sorular]));
  const icerik = document.createDocumentFragment();
  for (const parca of parcalar) {
    const kart = dugum('article');
    kart.append(dugum('h4', `Parça ${parca.id}`), dugum('span', siniflar[parca.sinif], 'etiket'),
      dugum('p', parca.metin));
    if (parca.nitelikler.length) {
      kart.append(dugum('p', `Nitelikler: ${parca.nitelikler.map(kod => siniflar[kod]).join(', ')}`));
    }
    if (parca.kanit) kart.append(dugum('p', `Sınıflandırma ipucu: ${parca.kanit}`, 'kanit'));
    if (soruHaritasi.has(parca.id)) {
      kart.append(dugum('strong', 'Doğrulama soruları'),
        liste(soruHaritasi.get(parca.id).map(({ soru, nereye }) => `${soru} ${nereye}`)));
    }
    if (soruHaritasi.has(parca.id)) kart.append(kaynakArama(parca));
    if (soruHaritasi.has(parca.id) || notlar[parca.id]) kart.append(kaynakAlanlari(parca));
    icerik.append(kart);
  }
  $('parcalar').append(icerik);
  $('claude-ac').href = claudeBaglantisi(istem) || 'https://claude.ai/new';
  if (odak) $('sonuc-baslik').focus();
}

function hesapla(yeniParcalar = iddiaAyristir(metin)) {
  parcalar = yeniParcalar;
  isaretListesi = isaretler(metin, parcalar);
  sorular = dogrulamaSorulari(parcalar, isaretListesi);
  istem = iddiaIstemi(metin, parcalar, isaretListesi);
}

$('metin').value = taslak;
$('metin').oninput = () => {
  taslak = $('metin').value;
  kaydet();
};

$('iddia-form').onsubmit = olay => {
  olay.preventDefault();
  const yeniMetin = $('metin').value.trim();
  const yeniParcalar = iddiaAyristir(yeniMetin);
  if (!yeniParcalar.length) {
    bildir('İncelemek için harf içeren bir başlık veya gönderi yaz.');
    $('metin').focus();
    return;
  }
  incelemeyiKaydet(yeniMetin, yeniParcalar);
  bildir(`${parcalar.length} parça incelendi. ${isaretListesi.length} işaret bulundu.`);
  kaydet();
};

function incelemeyiKaydet(yeniMetin, yeniParcalar) {
  if (yeniMetin !== metin) {
    notlar = {};
    claudeMetni = '';
  }
  metin = yeniMetin;
  taslak = $('metin').value;
  hesapla(yeniParcalar);
  incelemeGoster(true);
}

async function paylasilanIddiayiYukle() {
  const hash = location.hash;
  if (!hash.startsWith('#iddia=')) return;
  const iddia = await iddiaCoz(hash.slice('#iddia='.length));
  if (location.hash !== hash) return;

  // Reddedilen veya bozuk bağlantı da yenilemede tekrar sorulmasın.
  history.replaceState(history.state, '', location.pathname + location.search);
  const yeniMetin = iddia?.metin.trim() ?? '';
  const yeniParcalar = iddiaAyristir(yeniMetin);
  if (!yeniParcalar.length) {
    bildir('İddia bağlantısı okunamadı. Bağlantının tamamını açmayı dene.');
    return;
  }

  const kutudakiMetin = $('metin').value.trim();
  const kaynakNotuVar = Object.values(notlar).some(not =>
    [not.kaynak, not.not, not.durum].some(deger => deger?.trim()));
  if (kutudakiMetin && metin !== yeniMetin && kaynakNotuVar &&
      !window.confirm('Paylaşılan iddiayı açarsan mevcut incelemenin kaynak notları silinecek. Devam edilsin mi?')) return;

  $('metin').value = iddia.metin;
  incelemeyiKaydet(yeniMetin, yeniParcalar);
  kaydet();
  bildir('Paylaşılan iddia yüklendi ve incelendi. Kaynak notların bağlantıya dahil değildir.');
}

for (const { ad, metin } of ornekler) {
  const sec = dugum('button', ad);
  sec.type = 'button';
  sec.onclick = () => {
    $('metin').value = taslak = metin;
    kaydet();
    $('metin').focus();
  };
  $('ornekler').append(sec);
}

async function kopyala(metin, kutu, alan, basari, yedekMesaji = 'Metin seçildi. Tarayıcının kopyalama komutunu kullan.') {
  try {
    await navigator.clipboard.writeText(metin);
    bildir(basari);
  } catch {
    $(kutu).hidden = false;
    $(alan).value = metin;
    $(alan).focus();
    $(alan).select();
    bildir(yedekMesaji);
  }
}

$('iddiayi-paylas').onclick = async () => {
  const dugme = $('iddiayi-paylas');
  const paylasilanMetin = metin;
  dugme.disabled = true;
  $('paylas-yedek').hidden = true;
  $('paylas-uyari').textContent = '';
  try {
    const kod = await iddiaKodla({ metin: paylasilanMetin });
    // Sıkıştırma sürerken başka bir iddia incelenmiş olabilir.
    if (paylasilanMetin !== metin) return;
    const url = paylasimAdresi(location.href, kod);
    if (url.length > BAGLANTI_SINIRI) {
      $('paylas-uyari').textContent = 'Bağlantı 8.000 karakteri aşıyor. Bazı uygulamalar bağlantıyı kesebilir.';
    }

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url });
        return;
      } catch (hata) {
        if (hata.name === 'AbortError') return;
      }
    }
    await kopyala(url, 'paylas-yedek', 'paylas-metni', 'İddia bağlantısı kopyalandı.',
      'İddia bağlantısı seçildi. Tarayıcının kopyalama komutunu kullan.');
  } catch (hata) {
    bildir(hata instanceof RangeError ? hata.message : 'İddia bağlantısı oluşturulamadı.');
  } finally {
    dugme.disabled = false;
  }
};

$('rapor-kopyala').onclick = () => kopyala(ozetRapor(parcalar, notlar, metin), 'rapor-yedek', 'rapor-metni', 'Rapor kopyalandı.');
$('rapor-indir').onclick = () => {
  const url = URL.createObjectURL(new Blob([ozetRapor(parcalar, notlar, metin)], { type: 'text/markdown;charset=utf-8' }));
  const baglanti = dugum('a');
  baglanti.href = url;
  baglanti.download = 'iddia-inceleme-raporu.md';
  baglanti.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  bildir('Rapor indirmeye hazırlandı.');
};

function baskiHazirla() {
  if (!metin) return;
  const baski = $('baski');
  baski.replaceChildren(dugum('h1', 'İddia inceleme raporu'), dugum('h2', 'İddia'), dugum('p', metin),
    dugum('h2', 'Parçalar'), liste(parcalar.map(({ id, metin, sinif, kanit, nitelikler }) =>
      [`${id}. ${metin}`, siniflar[sinif], nitelikler.length && `Nitelikler: ${nitelikler.map(kod => siniflar[kod]).join(', ')}`, kanit].filter(Boolean).join(' — '))),
    dugum('h2', 'İşaretler'), isaretListesi.length ? liste(isaretListesi.map(({ kanit, aciklama }) => `${kanit} — ${aciklama}`)) : dugum('p', 'İşaret bulunmadı.'),
    dugum('h2', 'Öğrencinin bulguları'));
  const bulgular = parcalar.flatMap(({ id }) => {
    const { kaynak, not, durum } = notlar[id] || {};
    const icerik = [Object.hasOwn(durumlar, durum) ? durumlar[durum] : '', kaynak, not].filter(Boolean);
    return icerik.length ? [`Parça ${id} — ${icerik.join(' — ')}`] : [];
  });
  baski.append(bulgular.length ? liste(bulgular) : dugum('p', 'Kaynak notu eklenmedi.'),
    dugum('h2', 'Açık sorular'), sorular.length ? liste(sorular.flatMap(({ parcaId, sorular }) =>
      sorular.map(({ soru, nereye }) => `Parça ${parcaId} — ${soru} ${nereye}`))) : dugum('p', 'Doğrulama sorusu üretilmedi.'));
  baski.hidden = false;
}

$('rapor-yazdir').onclick = () => window.print();
window.addEventListener('beforeprint', baskiHazirla);
window.addEventListener('afterprint', () => { $('baski').hidden = true; });

$('istem-kopyala').onclick = () => kopyala(istem, 'istem-yedek', 'istem-metni', 'Claude istemi kopyalandı.');
$('claude-ac').onclick = () => {
  if ($('claude-ac').href.endsWith('/new')) {
    $('istem-yedek').hidden = false;
    $('istem-metni').value = istem;
    $('istem-metni').select();
    bildir('İstem uzun olduğu için Claude’da yeni bir sohbet açıldı. İstemi kopyalayıp sohbete yapıştır.');
  }
};
$('claude-metni').oninput = () => {
  claudeMetni = $('claude-metni').value;
  kaydet();
};
function claudeGoster() {
  const sonuc = claudeYaniti(claudeMetni, metin);
  const kutu = $('claude-sonuc');
  kutu.replaceChildren();
  if (!sonuc) {
    kutu.append(dugum('p', 'Beklenen JSON biçiminde yanıt bulunamadı. Tam yanıtı yapıştır.', 'dikkat'));
    return;
  }
  kutu.append(dugum('h3', 'Claude’un açıklaması'), dugum('p', sonuc.aciklama));
  const bolumler = [
    ['Parçalama değerlendirmesi', sonuc.parcalar.map(({ alinti, degerlendirme }) => `“${alinti}” — ${degerlendirme}`)],
    ['Bakılacak kaynaklar', sonuc.kaynaklar.map(({ alinti, tur, gerekce }) => `“${alinti}” — ${tur}. ${gerekce}`)],
    ['Bağlam eksikleri', sonuc.baglamEksikleri]
  ];
  for (const [baslik, ogeler] of bolumler) {
    if (ogeler.length) kutu.append(dugum('h4', baslik), liste(ogeler));
  }
  if (sonuc.atilan) kutu.append(dugum('p', `${sonuc.atilan} öğe biçim veya alıntı kontrolünden geçmedi.`));
}
$('claude-form').onsubmit = olay => {
  olay.preventDefault();
  claudeMetni = $('claude-metni').value;
  claudeGoster();
  bildir('Claude yanıtı işlendi.');
  kaydet();
};

function alistirmaGoster(odak = false) {
  const kutu = $('soru');
  const yanitlanan = alistirmalar.filter((_, i) => Boolean(yanitlar[i])).length;
  $('puan').textContent = `Skor ${puanla(yanitlar)} / ${alistirmalar.length} · ${yanitlanan} yanıtlandı`;
  kutu.replaceChildren();
  if (soruNo >= alistirmalar.length) {
    const baslik = dugum('h3', 'Alıştırma tamamlandı');
    baslik.tabIndex = -1;
    const tekrar = dugum('button', 'Yeniden başla');
    tekrar.onclick = () => {
      yanitlar = [];
      soruNo = 0;
      kaydet();
      alistirmaGoster(true);
    };
    kutu.append(baslik, tekrar);
    if (odak) baslik.focus();
    return;
  }
  const [metin, dogru, aciklama] = alistirmalar[soruNo];
  const baslik = dugum('h3', `Soru ${soruNo + 1} / ${alistirmalar.length}`);
  baslik.tabIndex = -1;
  const secenekler = dugum('div', undefined, 'eylemler');
  const geriBildirim = dugum('p');
  geriBildirim.setAttribute('role', 'status');
  const sonraki = dugum('button', soruNo === alistirmalar.length - 1 ? 'Skoru göster' : 'Sonraki soru');
  sonraki.hidden = !yanitlar[soruNo];
  sonraki.onclick = () => {
    soruNo++;
    alistirmaGoster(true);
  };
  function yanitiGoster() {
    const secim = yanitlar[soruNo];
    geriBildirim.textContent = secim
      ? `${secim === dogru ? 'Doğru.' : `Beklenen sınıf: ${siniflar[dogru]}.`} ${aciklama}` : '';
    for (const dugme of secenekler.children) {
      dugme.setAttribute('aria-pressed', String(dugme.value === secim));
      if (secim) dugme.setAttribute('aria-disabled', 'true');
    }
    sonraki.hidden = !secim;
  }
  for (const [sinif, ad] of Object.entries(siniflar)) {
    const sec = dugum('button', ad);
    sec.value = sinif;
    sec.onclick = () => {
      if (yanitlar[soruNo]) return;
      yanitlar[soruNo] = sinif;
      yanitiGoster();
      $('puan').textContent = `Skor ${puanla(yanitlar)} / ${alistirmalar.length} · ${yanitlanan + 1} yanıtlandı`;
      kaydet();
    };
    secenekler.append(sec);
  }
  kutu.append(baslik, dugum('p', metin), secenekler, geriBildirim, sonraki);
  yanitiGoster();
  if (odak) baslik.focus();
}

$('sil').onclick = () => {
  if (!window.confirm('Bu tarayıcıdaki iddia, kaynak notları, Claude yanıtı, alıştırma ve tema tercihi silinsin mi?')) return;
  try {
    localStorage.removeItem(depoAnahtari);
  } catch {
    bildir('Tarayıcı saklanan verilere erişime izin vermedi.');
    return;
  }
  taslak = metin = claudeMetni = '';
  notlar = {};
  yanitlar = [];
  tema = undefined;
  soruNo = 0;
  $('metin').value = '';
  $('istem-metni').value = '';
  $('rapor-metni').value = '';
  $('baski').replaceChildren();
  hesapla();
  incelemeGoster();
  alistirmaGoster();
  temaGoster();
  bildir('Bu tarayıcıdaki çalışma verilerin silindi.');
};

hesapla();
if (!veri.parcalamaSurumu) notlar = eskiNotlariTasi(metin, parcalar, notlar);
incelemeGoster();
if (claudeMetni) claudeGoster();
const ilkBosSoru = alistirmalar.findIndex((_, i) => !yanitlar[i]);
soruNo = ilkBosSoru === -1 ? alistirmalar.length : ilkBosSoru;
alistirmaGoster();

window.addEventListener('hashchange', paylasilanIddiayiYukle);
paylasilanIddiayiYukle();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
