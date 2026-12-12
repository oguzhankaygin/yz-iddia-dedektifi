export const BAGLANTI_SINIRI = 8000;
const METIN_SINIRI = 20_000;
// JSON'da bir UTF-16 kod birimi en fazla altı bayt (\\uXXXX) tutar.
const BAYT_SINIRI = METIN_SINIRI * 6 + 12;
const KOD_SINIRI = Math.ceil((BAYT_SINIRI + 1024) * 4 / 3);

export async function iddiaKodla({ metin }) {
  if (typeof metin !== 'string') throw new TypeError('İddia metni gerekli.');
  if (metin.length > METIN_SINIRI) throw new RangeError('İddia metni 20.000 karakteri aşıyor.');
  const baytlar = new TextEncoder().encode(JSON.stringify({ metin }));
  const akis = new Blob([baytlar]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const sikisik = new Uint8Array(await new Response(akis).arrayBuffer());
  let ikili = '';
  for (const bayt of sikisik) ikili += String.fromCharCode(bayt);
  return '1.' + btoa(ikili).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function iddiaCoz(kod) {
  try {
    if (typeof kod !== 'string' || !kod.startsWith('1.') || kod.length > KOD_SINIRI + 2) return null;
    const govde = kod.slice(2);
    if (!govde || /[^A-Za-z0-9_-]/.test(govde)) return null;
    const ikili = atob(govde.replaceAll('-', '+').replaceAll('_', '/'));
    const baytlar = Uint8Array.from(ikili, karakter => karakter.charCodeAt(0));
    let konum = 0;
    // Açıcıya her yazmada verilen sıkıştırılmış veriyi sınırla.
    const girdi = new ReadableStream({
      pull(denetleyici) {
        const son = Math.min(konum + 1024, baytlar.length);
        denetleyici.enqueue(baytlar.subarray(konum, son));
        konum = son;
        if (konum === baytlar.length) denetleyici.close();
      },
    });
    const okuyucu = girdi.pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const cozucu = new TextDecoder('utf-8', { fatal: true });
    let boyut = 0;
    let json = '';
    try {
      while (true) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        boyut += value.length;
        if (boyut > BAYT_SINIRI) return null;
        json += cozucu.decode(value, { stream: true });
      }
    } finally {
      await okuyucu.cancel();
    }
    const { metin } = JSON.parse(json + cozucu.decode());
    if (typeof metin !== 'string' || metin.length > METIN_SINIRI) return null;
    return { metin };
  } catch {
    return null;
  }
}

export function paylasimAdresi(adres, kod) {
  const url = new URL(adres);
  url.search = '';
  // URL parçası HTTP isteğine eklenmez.
  url.hash = 'iddia=' + kod;
  return url.href;
}
