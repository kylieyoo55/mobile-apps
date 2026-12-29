// Builds src/data/vocabPool.json from existing Jalan Korea verified Korean vocabulary (811 entries).
import fs from 'node:fs';
import path from 'node:path';

const SRC_VOCAB = 'C:/Users/kylie/.gemini/antigravity/scratch/jalankorea/src/data/vocab.json';
const OUT_VOCAB = 'C:/Users/kylie/.gemini/antigravity/scratch/jalan-korea/src/data/vocabPool.json';

const INITIAL = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
const MEDIAL = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
const FINAL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'p', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

function rom(s) {
  let out = '';
  let prev = false;
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      const syl = INITIAL[Math.floor(idx / 588)] + MEDIAL[Math.floor((idx % 588) / 28)] + FINAL[idx % 28];
      if (prev) out += '-';
      out += syl;
      prev = true;
    } else {
      out += ch;
      prev = false;
    }
  }
  return out.replace(/p-n/g, 'm-n').replace(/k-n/g, 'ng-n').replace(/\s+/g, ' ').trim();
}

const raw = JSON.parse(fs.readFileSync(SRC_VOCAB, 'utf8'));
const clean = raw
  .filter((x) => x.ko && x.meaningId && x.meaningEn)
  .map((x, idx) => ({
    id: x.id || `w${String(idx + 1).padStart(4, '0')}`,
    ko: x.ko.trim(),
    rom: rom(x.ko.trim()),
    idM: x.meaningId.trim(),
    enM: x.meaningEn.trim(),
    exKo: (x.exampleKo || `${x.ko.trim()} 있어요.`).trim(),
    exId: (x.exampleId || `Ada ${x.meaningId.trim()}.`).trim(),
    exEn: (x.exampleEn || `Here is ${x.meaningEn.trim()}.`).trim(),
    step: Number(x.step || 1),
  }));

fs.mkdirSync(path.dirname(OUT_VOCAB), { recursive: true });
fs.writeFileSync(OUT_VOCAB, JSON.stringify(clean), 'utf8');
console.log(`Built vocabPool.json with ${clean.length} authentic Korean words (${(fs.statSync(OUT_VOCAB).size / 1024).toFixed(1)} KB)`);
