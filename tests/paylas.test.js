import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { BAGLANTI_SINIRI, iddiaKodla, iddiaCoz, paylasimAdresi } from '../docs/lib/paylas.js';
import { ornekler } from '../docs/lib/ornekler.js';

const sahteKod = json => '1.' + deflateRawSync(json).toString('base64url');

test('paylaşım kodu Türkçe, emoji ve satır sonunu korur, yalnız iddia metnini taşır', async () => {
  const metin = 'Öğrenciler “yapay zekâ” iddiasını inceliyor 🔎\nİkinci satır.';
  const kod = await iddiaKodla({ metin, notlar: { 1: { not: 'özel', durum: 'destekliyor' } }, claudeMetni: 'özel' });
  assert.match(kod, /^1\.[A-Za-z0-9_-]+$/u);
  assert.deepEqual(JSON.parse(inflateRawSync(Buffer.from(kod.slice(2), 'base64url'))), { metin });
  assert.deepEqual(await iddiaCoz(kod), { metin });
});

test('kurgusal örneklerin tam bağlantısı paylaşım sınırının altında kalır', async () => {
  for (const { ad, metin } of ornekler) {
    const kod = await iddiaKodla({ metin });
    const adres = paylasimAdresi('https://oguzhankaygin.github.io/yz-iddia-dedektifi/', kod);
    assert.ok(adres.length < BAGLANTI_SINIRI, ad);
    assert.deepEqual(await iddiaCoz(kod), { metin });
  }
});

test('bozuk kod, yanlış sürüm, geçersiz JSON ve geçersiz alanlar null döndürür', async () => {
  const kod = await iddiaKodla({ metin: 'Bir iddia.' });
  for (const deger of [null, {}, '1.', '1.!!!', '1.AA', '2.' + kod.slice(2),
    sahteKod('{metin:'), sahteKod('{}'), sahteKod('null'), sahteKod('{"metin":1}'),
    sahteKod(Buffer.from([0xff])), '1.' + 'A'.repeat(200_000)]) {
    assert.equal(await iddiaCoz(deger), null);
  }
});

test('20.000 kod birimi sınırı hem kodlama hem çözmede uygulanır', async () => {
  for (const metin of ['ş'.repeat(20_000), '🔎'.repeat(10_000), '\u0000'.repeat(20_000)]) {
    assert.deepEqual(await iddiaCoz(await iddiaKodla({ metin })), { metin });
  }
  const metin = 'ğ'.repeat(20_001);
  await assert.rejects(iddiaKodla({ metin }), RangeError);
  assert.equal(await iddiaCoz(sahteKod(JSON.stringify({ metin }))), null);
});

test('aşırı açılım ve 100 KB geçersiz JSON 200 ms altında reddedilir', async () => {
  const bombKod = sahteKod(JSON.stringify({ metin: 'a'.repeat(1_000_000) }));
  const bozukKod = sahteKod('{'.repeat(100_000));
  for (const kod of [bombKod, bozukKod]) {
    assert.equal(await iddiaCoz(kod), null);
    const baslangic = performance.now();
    assert.equal(await iddiaCoz(kod), null);
    const sure = performance.now() - baslangic;
    assert.ok(sure < 200, `Çözümleme ${sure.toFixed(1)} ms sürdü.`);
  }
});

test('paylaşım adresi eski sorguyu ve hash’i kaldırıp iddia kodunu ekler', () => {
  assert.equal(paylasimAdresi('https://example.org/arac/index.html?sinif=9#alistirma', '1.ab-_'),
    'https://example.org/arac/index.html#iddia=1.ab-_');
});
