// Official Jalan Korea Certificate A4 HTML diploma generator, PDF printer, downloader, and email sender.
import { Linking, Platform, Share } from 'react-native';
import { TRACK_META, type Certificate, type NL } from '../types';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildCertificateHtml(cert: Certificate, fallbackName = 'Learner'): string {
  const meta = TRACK_META[cert.track];
  const learner = cert.learnerName || fallbackName;
  const dateStr = cert.issuedAt.slice(0, 10);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Jalan Korea Certificate - ${esc(learner)} (${esc(meta.name.en)})</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; background: #F0F9FF; font-family: "Georgia", "Noto Serif KR", serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; color: #1E293B; }
  .cert { width: 1000px; max-width: 100%; aspect-ratio: 1.414 / 1; background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%); border: 12px solid #5AAFE6; padding: 18px; position: relative; box-shadow: 0 20px 60px rgba(14,116,144,0.14); }
  .inner { width: 100%; height: 100%; border: 2px solid #93C5FD; padding: 36px 52px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; }
  .brand { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; font-weight: 800; letter-spacing: 4px; color: #0284C7; text-transform: uppercase; }
  h1 { margin: 8px 0 4px; font-size: 38px; letter-spacing: 3px; color: #0F172A; font-weight: 700; }
  .sub { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; color: #64748B; letter-spacing: 1px; }
  .presented { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; color: #64748B; margin-bottom: 10px; letter-spacing: 1.5px; text-transform: uppercase; }
  .name { font-size: 46px; font-weight: 700; color: #0F172A; border-bottom: 2px solid #38BDF8; display: inline-block; padding: 0 32px 6px; min-width: 340px; }
  .pill { display: inline-block; margin-top: 14px; padding: 8px 22px; border-radius: 999px; background: #E0F2FE; border: 1.5px solid #38BDF8; color: #0369A1; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 16px; font-weight: 800; }
  .desc { max-width: 680px; margin: 12px auto 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 15px; line-height: 1.6; color: #475569; }
  .footer { width: 100%; display: flex; align-items: flex-end; justify-content: space-between; margin-top: 18px; padding-top: 16px; border-top: 1px solid #DBEAFE; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .meta-item { text-align: left; }
  .meta-item span { display: block; font-size: 10.5px; letter-spacing: 1.5px; color: #64748B; font-weight: 700; }
  .meta-item strong { display: block; font-size: 14px; color: #0F172A; margin-top: 3px; }
  .seal { width: 88px; height: 88px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #7DD3FC, #0284C7); border: 4px double #F0F9FF; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff; font-weight: 800; font-size: 10px; letter-spacing: 1px; box-shadow: 0 4px 12px rgba(2,132,199,0.28); }
  .seal b { font-size: 16px; }
  @media print { body { padding: 0; background: #fff; } .cert { box-shadow: none; width: 100%; height: 100vh; } }
</style>
</head>
<body>
  <div class="cert">
    <div class="inner">
      <div>
        <div class="brand">JALAN KOREA LANGUAGE ACADEMY</div>
        <h1>CERTIFICATE OF COMPLETION</h1>
        <div class="sub">수료증 · ${esc(meta.name.en)} · ${esc(meta.name.id)}</div>
      </div>
      <div>
        <div class="presented">THIS CERTIFIES THAT / SERTIFIKAT INI DIBERIKAN KEPADA</div>
        <div class="name">${esc(learner)}</div>
        <div><span class="pill">${esc(meta.name.en)} · Final Exam ${cert.score}%</span></div>
        <p class="desc">${esc(meta.desc.en)}<br />${esc(meta.desc.id)}</p>
      </div>
      <div class="footer">
        <div class="meta-item"><span>ISSUE DATE</span><strong>${esc(dateStr)}</strong></div>
        <div class="meta-item"><span>FINAL SCORE</span><strong>${cert.score}%</strong></div>
        <div class="seal"><span>VERIFIED</span><b>PASS</b><span>JALAN KR</span></div>
        <div class="meta-item" style="text-align:right"><span>CERTIFICATE ID</span><strong>${esc(cert.id)}</strong></div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export async function downloadCertificate(cert: Certificate, fallbackName = 'Learner'): Promise<boolean> {
  const html = buildCertificateHtml(cert, fallbackName);
  const learner = (cert.learnerName || fallbackName).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 30) || 'learner';
  const filename = `JalanKorea_Certificate_${cert.track.toUpperCase()}_${learner}.html`;
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  await Share.share({
    title: `Jalan Korea Certificate - ${cert.learnerName || fallbackName}`,
    message: `Jalan Korea Official Certificate\nName: ${cert.learnerName || fallbackName}\nTrack: ${TRACK_META[cert.track].name.en}\nScore: ${cert.score}%\nDate: ${cert.issuedAt.slice(0, 10)}\nID: ${cert.id}`,
  });
  return true;
}

export async function printCertificate(cert: Certificate, fallbackName = 'Learner'): Promise<boolean> {
  const html = buildCertificateHtml(cert, fallbackName);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const win = window.open('', '_blank', 'width=1080,height=780');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 350);
      return true;
    }
    return downloadCertificate(cert, fallbackName);
  }
  return downloadCertificate(cert, fallbackName);
}

export async function sendCertificateEmail(
  cert: Certificate,
  recipientEmail: string,
  nl: NL,
  fallbackName = 'Learner',
): Promise<{ ok: boolean; via: 'api' | 'mailto'; message?: string }> {
  const html = buildCertificateHtml(cert, fallbackName);
  const apiUrl = Platform.OS === 'web' ? '/api/send-certificate' : 'https://jalan-korea.vercel.app/api/send-certificate';
  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: recipientEmail,
        cert: { ...cert, learnerName: cert.learnerName || fallbackName, track: TRACK_META[cert.track].name[nl] },
        html,
      }),
    });
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (data.ok) return { ok: true, via: 'api', message: data.message };
    }
  } catch {
    // Graceful mailto fallback if offline or RESEND_API_KEY is not configured yet
  }
  const subject = encodeURIComponent(`[Jalan Korea] ${TRACK_META[cert.track].name.en} Certificate - ${cert.learnerName || fallbackName}`);
  const body = encodeURIComponent(
    `Jalan Korea Official Certificate of Completion\n\n` +
      `Name: ${cert.learnerName || fallbackName}\n` +
      `Course: ${TRACK_META[cert.track].name[nl]}\n` +
      `Score: ${cert.score}%\n` +
      `Issued: ${cert.issuedAt.slice(0, 10)}\n` +
      `ID: ${cert.id}\n`,
  );
  await Linking.openURL(`mailto:${encodeURIComponent(recipientEmail)}?subject=${subject}&body=${body}`);
  return { ok: true, via: 'mailto' };
}
