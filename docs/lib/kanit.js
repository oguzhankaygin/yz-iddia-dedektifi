import { dogrulamaSorulari, isaretler, siniflar } from './iddia.js';

export const durumlar = {
  desteklenmiyor: 'Desteklenmiyor',
  kismen: 'Kısmen destekleniyor',
  destekleniyor: 'Destekleniyor',
  bulunamadi: 'Kaynak bulunamadı'
};

// Eski kayıtlar notları virgülde de bölünen parçaların numarasıyla saklıyordu.
export function eskiNotlariTasi(metin, parcalar, notlar) {
  if (!Object.keys(notlar).length) return notlar;
  const bolumler = metin.split(/\r?\n|;|:(?=\s)|(?<=[!?])(?=\s|$)|(?<=\.)(?=\s{1,16}\p{Lu})|,(?!\d)|\s(?:ancak|fakat|oysa|çünkü)\s/u);
  const araliklar = [];
  let konum = 0;
  for (const parca of parcalar) {
    const bas = metin.indexOf(parca.metin, konum);
    konum = bas + parca.metin.length;
    araliklar.push({ id: parca.id, bas, son: konum });
  }

  const tasinan = {};
  let eskiId = 0;
  let yeniIndex = 0;
  konum = 0;
  for (let i = 0; i < bolumler.length; i++) {
    let ifade = bolumler[i];
    while (/(?:^|[^\p{L}])(?:M\.\s?[ÖS]\.|Dr\.|Prof\.|Doç\.|vd\.)$/iu.test(ifade) && bolumler[i + 1]) {
      ifade += bolumler[++i];
    }
    ifade = ifade.trim();
    if (!/\p{L}/u.test(ifade)) continue;
    const bas = metin.indexOf(ifade, konum);
    konum = bas + ifade.length;
    const kayit = notlar[++eskiId];
    while (araliklar[yeniIndex]?.son <= bas) yeniIndex++;
    const hedef = araliklar[yeniIndex];
    if (!kayit || !hedef || hedef.bas >= konum) continue;

    const onceki = tasinan[hedef.id];
    if (!onceki) {
      tasinan[hedef.id] = kayit;
      continue;
    }
    const ek = [ifade, kayit.kaynak, kayit.not,
      Object.hasOwn(durumlar, kayit.durum) ? durumlar[kayit.durum] : ''].filter(Boolean).join(' — ');
    tasinan[hedef.id] = {
      kaynak: onceki.kaynak || kayit.kaynak,
      not: [onceki.not, ek].filter(Boolean).join('\n'),
      durum: onceki.durum && kayit.durum && onceki.durum !== kayit.durum ? '' : onceki.durum || kayit.durum
    };
  }
  return tasinan;
}

function kacir(metin) {
  return String(metin ?? '').replace(/[\r\n]+/g, ' ').replace(/[\\|`*_{}\[\]<>#!~().+\-&]/g, '\\$&');
}

export function ozetRapor(parcalar, notlar = {}, metin = parcalar.map(parca => parca.metin).join('; ')) {
  const isaretListesi = isaretler(metin, parcalar);
  const bulgular = parcalar.filter(({ id }) => notlar[id]?.kaynak || notlar[id]?.not || notlar[id]?.durum);
  const acikSorular = dogrulamaSorulari(parcalar, isaretListesi);
  return [
    '# İddia inceleme raporu', '', '## İddia', '', kacir(metin),
    '', '## Parçalar', '', '| No | İfade | Sınıf | Nitelikler | Sınıflandırma ipucu |', '| --- | --- | --- | --- | --- |',
    ...parcalar.map(({ id, metin, sinif, kanit, nitelikler = [] }) =>
      `| ${id} | ${kacir(metin)} | ${siniflar[sinif]} | ${nitelikler.map(kod => siniflar[kod]).join(', ')} | ${kacir(kanit)} |`),
    '', '## İşaretler', '',
    ...(isaretListesi.length ? isaretListesi.map(({ kanit, aciklama }) => `- **${kacir(kanit)}** — ${aciklama}`) : ['İşaret bulunmadı.']),
    '', '## Öğrencinin bulguları', '',
    ...(bulgular.length ? bulgular.map(({ id }) => {
      const { kaynak, not, durum } = notlar[id];
      return `- Parça ${id}${Object.hasOwn(durumlar, durum) ? ` — ${durumlar[durum]}` : ''}${kaynak ? ` — Kaynak: ${kacir(kaynak)}` : ''}${not ? ` — ${kacir(not)}` : ''}`;
    }) : ['Kaynak notu eklenmedi.']),
    '', '## Açık sorular', '',
    ...(acikSorular.length ? acikSorular.flatMap(({ parcaId, sorular }) =>
      sorular.map(({ soru, nereye }) => `- Parça ${parcaId} — ${soru} ${nereye}`)) : ['Doğrulama sorusu üretilmedi.']),
    ''
  ].join('\n');
}
