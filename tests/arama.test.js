import test from 'node:test';
import assert from 'node:assert/strict';
import { aramaBaglantilari, aramaSorgusu, SORGU_SINIRI } from '../docs/lib/arama.js';

test('sorgu tık tuzağı ve dolgu sözcüklerini atar, adları ve sayıları korur', () => {
  assert.equal(aramaSorgusu('ŞOK! Uzmanlar açıkladı: Model-X %99 doğrulukla sınavı geçti.'), 'Model-X %99 doğrulukla sınavı');
  assert.equal(aramaSorgusu('2040’a kadar Model-X tüm yazılımcıların işini alacak.'), '2040 Model-X yazılımcıların işini alacak');
  assert.equal(aramaSorgusu('Kurgusal Kıyı Üniversitesi’nin çalışması'), 'Kurgusal Kıyı Üniversitesi çalışması');
});

test('sorgu sınırlıdır ve tekrar etmez', () => {
  const sorgu = aramaSorgusu('model model MODEL ' + Array.from({ length: 40 }, (_, i) => `sözcük${i}`).join(' '));
  assert.ok(sorgu.length <= SORGU_SINIRI);
  assert.equal(sorgu.split(' ').length, 8);
  assert.equal(sorgu.split(' ').filter(s => s.toLocaleLowerCase('tr') === 'model').length, 1);
  assert.equal(aramaSorgusu(''), '');
  assert.equal(aramaSorgusu(null), '');
});

test('bağlantılar sorguyu kodlar ve yalnızca https kullanır', () => {
  const ogeler = aramaBaglantilari('Model-X %99 & <b>');
  assert.equal(ogeler.length, 5);
  for (const { url } of ogeler) {
    assert.ok(url.startsWith('https://'));
    assert.doesNotMatch(url, /[<> ]/u);
  }
  assert.match(ogeler[0].url, /q=Model-X%20%2599%20%26%20%3Cb%3E$/u);
  assert.match(ogeler[3].url, /site%3Ateyit\.org/u);
  assert.deepEqual(aramaBaglantilari('   '), []);
});

test('sınırda kesilen emoji ve yalnız vekil karakter hata vermez', () => {
  assert.equal(aramaBaglantilari('a'.repeat(119) + '😀😀').length, 5);
  assert.equal(aramaBaglantilari('model \uD83D').length, 5);
});
