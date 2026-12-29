// Vercel Serverless TTS Proxy for Jalan Korea v2.0
// - Keeps GOOGLE_TTS_API_KEY 100% server-side (never exposed in client JS or APK bundles).
// - Enforces strict Zone A / Zone B voice whitelists, text length caps, and per-IP rate limiting.
// - Returns immutable Edge-cached MP3s keyed deterministically by SHA-256 so repeated audio costs $0.
const crypto = require('crypto');

const CHIRP3_VOICES = {
  f1: 'ko-KR-Chirp3-HD-Aoede',
  f2: 'ko-KR-Chirp3-HD-Despina',
  f3: 'ko-KR-Chirp3-HD-Achernar',
  f4: 'ko-KR-Chirp3-HD-Callirrhoe',
  m1: 'ko-KR-Chirp3-HD-Achird',
  m2: 'ko-KR-Chirp3-HD-Algenib',
  m3: 'ko-KR-Chirp3-HD-Charon',
};

const PRECISE_VOICES = {
  female: ['ko-KR-Standard-A', 'ko-KR-Wavenet-A'],
  male: ['ko-KR-Standard-C', 'ko-KR-Wavenet-C'],
};

const NEURAL2_FALLBACK = {
  female: 'ko-KR-Neural2-A',
  male: 'ko-KR-Neural2-C',
};

// Lightweight per-isolate sliding-window rate limiter (100 req / 60s per IP)
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 100;
const ipHits = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const prev = ipHits.get(ip) || [];
  const fresh = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  ipHits.set(ip, fresh);
  // Periodic cleanup to keep memory tiny
  if (ipHits.size > 2000) {
    for (const [k, list] of ipHits.entries()) {
      if (!list.length || now - list[list.length - 1] > RATE_WINDOW_MS) ipHits.delete(k);
    }
  }
  return true;
}

function isAllowedOrigin(origin) {
  if (!origin) return true; // Native mobile APK / direct GET requests have no Origin
  return /^https?:\/\/(localhost(:\d+)?|127\.0\.0\.1(:\d+)?|jalan-korea(-[a-z0-9-]+)?\.vercel\.app)$/i.test(origin);
}

async function synthesizeGoogle(apiKey, text, voiceName, speakingRate) {
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://jalan-korea.vercel.app/',
    },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ko-KR', name: voiceName },
      audioConfig: { audioEncoding: 'MP3', speakingRate },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google TTS ${res.status} (${voiceName}): ${errText.slice(0, 140)}`);
  }
  const data = await res.json();
  if (!data || !data.audioContent) throw new Error('Empty audioContent from Google TTS');
  return Buffer.from(data.audioContent, 'base64');
}

module.exports = async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (!isAllowedOrigin(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GOOGLE_TTS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_TTS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'TTS service not configured' });
  }

  const ip =
    String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
  }

  const params = req.method === 'GET' ? req.query || {} : req.body || {};
  const rawText = String(params.t ?? params.text ?? '').trim().normalize('NFC');
  const zone = String(params.z ?? params.zone ?? 'natural') === 'precise' ? 'precise' : 'natural';
  const voiceKey = String(params.v ?? params.voice ?? 'f1');
  const voice = Object.prototype.hasOwnProperty.call(CHIRP3_VOICES, voiceKey) ? voiceKey : 'f1';
  const parsedRate = Number(params.r ?? params.rate ?? (zone === 'precise' ? 0.82 : 0.92));
  const rate = Number.isFinite(parsedRate) ? Math.max(0.65, Math.min(1.1, +parsedRate.toFixed(2))) : 0.9;

  if (!rawText) {
    return res.status(400).json({ error: 'Missing text parameter' });
  }
  const maxLen = zone === 'precise' ? 40 : 360;
  if (rawText.length > maxLen) {
    return res.status(400).json({ error: `Text exceeds ${maxLen} char limit for ${zone} zone` });
  }

  const cacheHash = crypto
    .createHash('sha256')
    .update(`${zone}|${voice}|${rate}|${rawText}`)
    .digest('hex')
    .slice(0, 32);
  const etag = `"tts-${cacheHash}"`;
  if (req.headers['if-none-match'] === etag) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('ETag', etag);
    return res.status(304).end();
  }

  const isMale = voice === 'm1' || voice === 'm2' || voice === 'm3';
  const gender = isMale ? 'male' : 'female';
  const candidates =
    zone === 'precise'
      ? PRECISE_VOICES[gender]
      : [CHIRP3_VOICES[voice], NEURAL2_FALLBACK[gender], PRECISE_VOICES[gender][0]];

  let mp3Buffer = null;
  let lastError = null;
  for (const voiceName of candidates) {
    try {
      mp3Buffer = await synthesizeGoogle(apiKey, rawText, voiceName, rate);
      break;
    } catch (e) {
      lastError = e;
    }
  }

  if (!mp3Buffer) {
    console.error('[api/tts] synthesis failed:', lastError?.message || lastError);
    return res.status(502).json({ error: 'TTS synthesis failed' });
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Length', String(mp3Buffer.length));
  res.setHeader('ETag', etag);
  res.setHeader('X-TTS-Hash', cacheHash);
  // Global Vercel Edge CDN + Browser 1-year immutable cache for deterministic GET URLs
  res.setHeader(
    'Cache-Control',
    req.method === 'GET' ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'private, max-age=86400',
  );
  return res.status(200).send(mp3Buffer);
};
