// Registry of all authentic official-format mock exams:
// - TOPIK I:   6 full 70-Q papers (420 Qs) — Official NIIED Listening (30) + Reading (40)
// - TOPIK II: 12 graded Lv.3–6 papers (260 Qs) — Official NIIED Listening + Reading
// - EPS-TOPIK: 5 full 40-Q CBT papers (200 Qs) — Official HRD Korea Reading (20) + Listening (20)
import importedRaw from './imported.json';
import { OFFICIAL_EPS_SET1, OFFICIAL_EPS_SET2 } from './officialEps12';
import { OFFICIAL_EPS_SET3, OFFICIAL_EPS_SET4 } from './officialEps34';
import { OFFICIAL_TOPIK1_SET1 } from './officialTopik1';
import { OFFICIAL_TOPIK2_SET1, OFFICIAL_TOPIK2_SET2 } from './officialTopik2';
import type { AuthenticMockQ, ExamKind, ExamSectionSpec, MockExamPaper } from './types';

export type { AuthenticMockQ, ExamCard, ExamKind, ExamSectionSpec, MockExamPaper, MockSection } from './types';

type ImportedData = {
  t1: AuthenticMockQ[][];
  t2: AuthenticMockQ[][];
  eps: AuthenticMockQ[][];
};

const imported = importedRaw as ImportedData;

const T1_SECTIONS = (qs: AuthenticMockQ[]): ExamSectionSpec[] => {
  const l = qs.filter((q) => q.sec === 'L').length;
  const r = qs.filter((q) => q.sec === 'R').length;
  return [
    { sec: 'L', label: { id: 'Mendengar (듣기)', en: 'Listening (듣기)' }, minutes: 40, count: l },
    { sec: 'R', label: { id: 'Membaca (읽기)', en: 'Reading (읽기)' }, minutes: 60, count: r },
  ];
};

const T2_SECTIONS = (qs: AuthenticMockQ[], minsEach: number): ExamSectionSpec[] => {
  const l = qs.filter((q) => q.sec === 'L').length;
  const r = qs.filter((q) => q.sec === 'R').length;
  return [
    { sec: 'L', label: { id: 'Mendengar (듣기)', en: 'Listening (듣기)' }, minutes: minsEach, count: l },
    { sec: 'R', label: { id: 'Membaca (읽기)', en: 'Reading (읽기)' }, minutes: minsEach, count: r },
  ];
};

const EPS_SECTIONS = (qs: AuthenticMockQ[]): ExamSectionSpec[] => {
  const r = qs.filter((q) => q.sec === 'R').length;
  const l = qs.filter((q) => q.sec === 'L').length;
  // Authentic HRD Korea EPS-TOPIK CBT runs Reading FIRST (25 min), then Listening (25 min).
  return [
    { sec: 'R', label: { id: 'Membaca (읽기)', en: 'Reading (읽기)' }, minutes: 25, count: r },
    { sec: 'L', label: { id: 'Mendengar (듣기)', en: 'Listening (듣기)' }, minutes: 25, count: l },
  ];
};

const T1_TITLES: { title: { id: string; en: string }; subtitle: { id: string; en: string }; tag: { id: string; en: string } }[] = [
  {
    title: { id: 'Simulasi Resmi TOPIK I · Paket #1', en: 'Official Blueprint TOPIK I · Set #1' },
    subtitle: { id: 'Format asli NIIED: respons, lokasi, struk/papan info, urutan (가)-(라) & wacana panjang', en: 'Full NIIED blueprint: responses, places, notices/receipts, (가)-(라) ordering & long passages' },
    tag: { id: '1–2급 · Format Resmi', en: 'Lv. 1–2 · Official Format' },
  },
  {
    title: { id: 'TOPIK I Penuh · Paket #2 (Kehidupan Harian)', en: 'Full TOPIK I · Set #2 (Daily Life)' },
    subtitle: { id: '30 Mendengar + 40 Membaca · Belanja, transportasi, jadwal & percakapan harian', en: '30 Listening + 40 Reading · Shopping, transit, schedules & daily dialogue' },
    tag: { id: '1–2급 · 70 Soal', en: 'Lv. 1–2 · 70 Qs' },
  },
  {
    title: { id: 'TOPIK I Penuh · Paket #3 (Kampus & Kerja)', en: 'Full TOPIK I · Set #3 (Campus & Office)' },
    subtitle: { id: '30 Mendengar + 40 Membaca · Pertemuan, janji, perjalanan & perpustakaan', en: '30 Listening + 40 Reading · Meetings, plans, travel & library' },
    tag: { id: '1–2급 · 70 Soal', en: 'Lv. 1–2 · 70 Qs' },
  },
  {
    title: { id: 'TOPIK I Penuh · Paket #4 (Fasilitas Umum)', en: 'Full TOPIK I · Set #4 (Public Life)' },
    subtitle: { id: '30 Mendengar + 40 Membaca · Rumah sakit, bank, kantor pos & pengumuman', en: '30 Listening + 40 Reading · Hospitals, banks, post office & notices' },
    tag: { id: '1–2급 · 70 Soal', en: 'Lv. 1–2 · 70 Qs' },
  },
  {
    title: { id: 'TOPIK I Penuh · Paket #5 (Budaya & Waktu)', en: 'Full TOPIK I · Set #5 (Culture & Time)' },
    subtitle: { id: '30 Mendengar + 40 Membaca · Perhitungan waktu, cuaca, hobi & kesehatan', en: '30 Listening + 40 Reading · Time math, weather, hobbies & health' },
    tag: { id: '1–2급 · 70 Soal', en: 'Lv. 1–2 · 70 Qs' },
  },
  {
    title: { id: 'TOPIK I Penuh · Paket #6 (Ujian Akhir)', en: 'Full TOPIK I · Set #6 (Final Mastery)' },
    subtitle: { id: '30 Mendengar + 40 Membaca · Evaluasi menyeluruh target lulus TOPIK I Level 2', en: '30 Listening + 40 Reading · Comprehensive mock targeting TOPIK I Level 2' },
    tag: { id: '2급 Target · 70 Soal', en: 'Lv. 2 Target · 70 Qs' },
  },
];

const T2_IMPORTED_META: { lv: { id: string; en: string }; title: { id: string; en: string }; sub: { id: string; en: string } }[] = [
  { lv: { id: '3급 · Menengah', en: 'Lv. 3 · Intermediate' }, title: { id: 'TOPIK II · Paket #3 (Jembatan 3급)', en: 'TOPIK II · Set #3 (Lv. 3 Bridge)' }, sub: { id: '10 Mendengar + 10 Membaca · Dialog kantor, pengumuman & gagasan utama', en: '10 Listening + 10 Reading · Office dialogue, notices & main ideas' } },
  { lv: { id: '3급 · Menengah', en: 'Lv. 3 · Intermediate' }, title: { id: 'TOPIK II · Paket #4 (Sosial & Harian)', en: 'TOPIK II · Set #4 (Society & Daily)' }, sub: { id: '10 Mendengar + 10 Membaca · Kesesuaian isi, rumpang & konteks wacana', en: '10 Listening + 10 Reading · Content match, cloze & discourse context' } },
  { lv: { id: '3–4급 · Menengah', en: 'Lv. 3–4 · Mid-Int' }, title: { id: 'TOPIK II · Paket #5 (Gaya Hidup)', en: 'TOPIK II · Set #5 (Modern Lifestyle)' }, sub: { id: '10 Mendengar + 10 Membaca · Tren masyarakat, budaya kerja & kesimpulan', en: '10 Listening + 10 Reading · Social trends, work culture & conclusions' } },
  { lv: { id: '4급 · Menengah Atas', en: 'Lv. 4 · Upper-Int' }, title: { id: 'TOPIK II · Paket #6 (Berita & Opini)', en: 'TOPIK II · Set #6 (News & Opinion)' }, sub: { id: '10 Mendengar + 10 Membaca · Laporan berita, sikap pembicara & logika teks', en: '10 Listening + 10 Reading · News briefs, speaker tone & text logic' } },
  { lv: { id: '4급 · Menengah Atas', en: 'Lv. 4 · Upper-Int' }, title: { id: 'TOPIK II · Paket #7 (Ekonomi & Konsumen)', en: 'TOPIK II · Set #7 (Economy & Consumers)' }, sub: { id: '10 Mendengar + 10 Membaca · Tren pasar, lingkungan & argumen', en: '10 Listening + 10 Reading · Market trends, environment & arguments' } },
  { lv: { id: '4–5급 · Lanjutan', en: 'Lv. 4–5 · Pre-Adv' }, title: { id: 'TOPIK II · Paket #8 (Teknologi & Kota)', en: 'TOPIK II · Set #8 (Tech & Urban Life)' }, sub: { id: '10 Mendengar + 10 Membaca · Digitalisasi, tata kota & teks eksposisi', en: '10 Listening + 10 Reading · Digitalization, urban policy & exposition' } },
  { lv: { id: '5급 · Lanjutan', en: 'Lv. 5 · Advanced' }, title: { id: 'TOPIK II · Paket #9 (Budaya & Media)', en: 'TOPIK II · Set #9 (Culture & Media)' }, sub: { id: '10 Mendengar + 10 Membaca · Kritik media, psikologi & inferensi', en: '10 Listening + 10 Reading · Media critique, psychology & inference' } },
  { lv: { id: '5급 · Lanjutan', en: 'Lv. 5 · Advanced' }, title: { id: 'TOPIK II · Paket #10 (Sains & Kesehatan)', en: 'TOPIK II · Set #10 (Science & Health)' }, sub: { id: '10 Mendengar + 10 Membaca · Riset ilmiah, kebijakan publik & nada penulis', en: '10 Listening + 10 Reading · Scientific findings, policy & author tone' } },
  { lv: { id: '5–6급 · Mahir', en: 'Lv. 5–6 · High Adv' }, title: { id: 'TOPIK II · Paket #11 (Kebijakan & Etika)', en: 'TOPIK II · Set #11 (Policy & Ethics)' }, sub: { id: '10 Mendengar + 10 Membaca · Debat publik, hukum & analisis kritis', en: '10 Listening + 10 Reading · Public debate, law & critical analysis' } },
  { lv: { id: '6급 · Master', en: 'Lv. 6 · Master' }, title: { id: 'TOPIK II · Paket #12 (Akademis 6급)', en: 'TOPIK II · Set #12 (Academic Lv. 6)' }, sub: { id: '10 Mendengar + 10 Membaca · Esai filosofis, sejarah, seni & globalisasi', en: '10 Listening + 10 Reading · Philosophy, history, arts & global discourse' } },
];

const ALL_PAPERS: Record<ExamKind, MockExamPaper[]> = {
  'TOPIK I': [
    OFFICIAL_TOPIK1_SET1,
    ...imported.t1,
  ].map((qs, idx) => {
    const meta = T1_TITLES[idx] ?? T1_TITLES[1];
    return {
      exam: 'TOPIK I',
      setNum: idx + 1,
      code: `TOPIK I · 제${idx + 1}회`,
      levelTag: meta.tag,
      title: meta.title,
      subtitle: meta.subtitle,
      totalPoints: 200,
      passRule: { id: '1급 ≥ 80점 · 2급 ≥ 140점 (dari 200)', en: 'Lv.1 ≥ 80 · Lv.2 ≥ 140 (out of 200)' },
      sections: T1_SECTIONS(qs),
      questions: qs,
    };
  }),

  'TOPIK II': [
    {
      exam: 'TOPIK II',
      setNum: 1,
      code: 'TOPIK II · 제1회 (3~4급)',
      levelTag: { id: '3–4급 · Format Resmi', en: 'Lv. 3–4 · Official Format' },
      title: { id: 'Simulasi Resmi TOPIK II · Paket #1 (3–4급)', en: 'Official Blueprint TOPIK II · Set #1 (Lv. 3–4)' },
      subtitle: { id: '15 Mendengar + 15 Membaca · Tata bahasa, grafik survei, urutan (가)-(라), judul koran & sisip kalimat', en: '15 Listening + 15 Reading · Grammar, survey chart, (가)-(라) order, news headlines & insertion' },
      totalPoints: 200,
      passRule: { id: '3급 ≥ 80 · 4급 ≥ 100 · 5급 ≥ 130 · 6급 ≥ 160', en: 'Lv.3 ≥ 80 · Lv.4 ≥ 100 · Lv.5 ≥ 130 · Lv.6 ≥ 160' },
      sections: T2_SECTIONS(OFFICIAL_TOPIK2_SET1, 25),
      questions: OFFICIAL_TOPIK2_SET1,
    },
    {
      exam: 'TOPIK II',
      setNum: 2,
      code: 'TOPIK II · 제2회 (5~6급)',
      levelTag: { id: '5–6급 · Format Resmi', en: 'Lv. 5–6 · Official Format' },
      title: { id: 'Simulasi Resmi TOPIK II · Paket #2 (5–6급)', en: 'Official Blueprint TOPIK II · Set #2 (Lv. 5–6)' },
      subtitle: { id: '15 Mendengar + 15 Membaca · Kuliah akademis, tajuk berita, tabel data, sikap penulis & inferensi', en: '15 Listening + 15 Reading · Academic lectures, headlines, data table, attitude & inference' },
      totalPoints: 200,
      passRule: { id: '3급 ≥ 80 · 4급 ≥ 100 · 5급 ≥ 130 · 6급 ≥ 160', en: 'Lv.3 ≥ 80 · Lv.4 ≥ 100 · Lv.5 ≥ 130 · Lv.6 ≥ 160' },
      sections: T2_SECTIONS(OFFICIAL_TOPIK2_SET2, 30),
      questions: OFFICIAL_TOPIK2_SET2,
    },
    ...imported.t2.map((qs, idx): MockExamPaper => {
      const m = T2_IMPORTED_META[idx] ?? T2_IMPORTED_META[0];
      return {
        exam: 'TOPIK II',
        setNum: idx + 3,
        code: `TOPIK II · 제${idx + 3}회`,
        levelTag: m.lv,
        title: m.title,
        subtitle: m.sub,
        totalPoints: 200,
        passRule: { id: '3급 ≥ 80 · 4급 ≥ 100 · 5급 ≥ 130 · 6급 ≥ 160', en: 'Lv.3 ≥ 80 · Lv.4 ≥ 100 · Lv.5 ≥ 130 · Lv.6 ≥ 160' },
        sections: T2_SECTIONS(qs, 20),
        questions: qs,
      };
    }),
  ],

  'EPS-TOPIK': [
    {
      exam: 'EPS-TOPIK',
      setNum: 1,
      code: 'EPS-TOPIK CBT · 제1회',
      levelTag: { id: 'HRD CBT · Manufaktur & K3', en: 'HRD CBT · Manufacturing & Safety' },
      title: { id: 'EPS-TOPIK CBT Resmi · Paket #1 (Pabrik & K3)', en: 'Official EPS-TOPIK CBT · Set #1 (Factory & Safety)' },
      subtitle: { id: '20 Membaca (25m) + 20 Mendengar (25m) · Rambu K3, jadwal shift, aturan mesin & dialog pabrik', en: '20 Reading (25m) + 20 Listening (25m) · Safety signs, shift table, machine rules & factory audio' },
      totalPoints: 200,
      passRule: { id: 'Lulus CBT ≥ 110 / 200 poin (Audio maks. 2x putar)', en: 'CBT Pass ≥ 110 / 200 pts (Max 2 audio plays)' },
      sections: EPS_SECTIONS(OFFICIAL_EPS_SET1),
      questions: OFFICIAL_EPS_SET1,
    },
    {
      exam: 'EPS-TOPIK',
      setNum: 2,
      code: 'EPS-TOPIK CBT · 제2회',
      levelTag: { id: 'HRD CBT · Konstruksi & Alat', en: 'HRD CBT · Construction & Tools' },
      title: { id: 'EPS-TOPIK CBT Resmi · Paket #2 (Konstruksi & Alat)', en: 'Official EPS-TOPIK CBT · Set #2 (Construction & Tools)' },
      subtitle: { id: '20 Membaca (25m) + 20 Mendengar (25m) · Rambu APD, perkakas, keselamatan proyek & dialog lapangan', en: '20 Reading (25m) + 20 Listening (25m) · PPE signs, tools, site safety & field dialogues' },
      totalPoints: 200,
      passRule: { id: 'Lulus CBT ≥ 110 / 200 poin (Audio maks. 2x putar)', en: 'CBT Pass ≥ 110 / 200 pts (Max 2 audio plays)' },
      sections: EPS_SECTIONS(OFFICIAL_EPS_SET2),
      questions: OFFICIAL_EPS_SET2,
    },
    {
      exam: 'EPS-TOPIK',
      setNum: 3,
      code: 'EPS-TOPIK CBT · 제3회',
      levelTag: { id: 'HRD CBT · Hukum Kerja & Hidup', en: 'HRD CBT · Labor Law & Life' },
      title: { id: 'EPS-TOPIK CBT Resmi · Paket #3 (Slip Gaji, Asrama & Visa)', en: 'Official EPS-TOPIK CBT · Set #3 (Payslip, Dorm & Visa)' },
      subtitle: { id: '20 Membaca (25m) + 20 Mendengar (25m) · Slip gaji, aturan asrama, HiKorea, bank & rumah sakit', en: '20 Reading (25m) + 20 Listening (25m) · Payslip, dorm rules, HiKorea, bank & clinic' },
      totalPoints: 200,
      passRule: { id: 'Lulus CBT ≥ 110 / 200 poin (Audio maks. 2x putar)', en: 'CBT Pass ≥ 110 / 200 pts (Max 2 audio plays)' },
      sections: EPS_SECTIONS(OFFICIAL_EPS_SET3),
      questions: OFFICIAL_EPS_SET3,
    },
    {
      exam: 'EPS-TOPIK',
      setNum: 4,
      code: 'EPS-TOPIK CBT · 제4회',
      levelTag: { id: 'HRD CBT · Logistik & Pertanian', en: 'HRD CBT · Logistics & Agriculture' },
      title: { id: 'EPS-TOPIK CBT Resmi · Paket #4 (Gudang, Forklift & Tani)', en: 'Official EPS-TOPIK CBT · Set #4 (Warehouse & Farming)' },
      subtitle: { id: '20 Membaca (25m) + 20 Mendengar (25m) · Rambu forklift, gudang beku, tabel pengiriman & panen', en: '20 Reading (25m) + 20 Listening (25m) · Forklift signs, cold storage, dispatch table & harvest' },
      totalPoints: 200,
      passRule: { id: 'Lulus CBT ≥ 110 / 200 poin (Audio maks. 2x putar)', en: 'CBT Pass ≥ 110 / 200 pts (Max 2 audio plays)' },
      sections: EPS_SECTIONS(OFFICIAL_EPS_SET4),
      questions: OFFICIAL_EPS_SET4,
    },
    {
      exam: 'EPS-TOPIK',
      setNum: 5,
      code: 'EPS-TOPIK CBT · 제5회',
      levelTag: { id: 'HRD CBT · Evaluasi Komprehensif', en: 'HRD CBT · Comprehensive' },
      title: { id: 'EPS-TOPIK CBT Resmi · Paket #5 (Evaluasi Lengkap)', en: 'Official EPS-TOPIK CBT · Set #5 (Full Review)' },
      subtitle: { id: '20 Membaca (25m) + 20 Mendengar (25m) · Campuran kerja pabrik, asrama, transportasi & kesehatan', en: '20 Reading (25m) + 20 Listening (25m) · Factory, dorm, transit & health comprehensive mock' },
      totalPoints: 200,
      passRule: { id: 'Lulus CBT ≥ 110 / 200 poin (Audio maks. 2x putar)', en: 'CBT Pass ≥ 110 / 200 pts (Max 2 audio plays)' },
      sections: EPS_SECTIONS(imported.eps[0]),
      questions: imported.eps[0],
    },
  ],
};

export function listMockPapers(exam: ExamKind): MockExamPaper[] {
  return ALL_PAPERS[exam];
}

export function getMockPaper(exam: ExamKind, setNum: number): MockExamPaper {
  const list = ALL_PAPERS[exam];
  return list.find((p) => p.setNum === setNum) ?? list[0];
}

/** Builds a balanced 20-question Quick Practice version (10 per section) preserving section order & variety. */
export function buildQuickPracticePaper(paper: MockExamPaper): MockExamPaper {
  if (paper.questions.length <= 20) return paper;
  const pickEvenly = (arr: AuthenticMockQ[], n: number): AuthenticMockQ[] => {
    if (arr.length <= n) return arr;
    const out: AuthenticMockQ[] = [];
    for (let i = 0; i < n; i++) {
      const idx = Math.floor((i * arr.length) / n);
      out.push(arr[idx]);
    }
    return out;
  };
  const firstSec = paper.sections[0].sec;
  const secondSec = paper.sections[1]?.sec;
  const q1 = pickEvenly(paper.questions.filter((q) => q.sec === firstSec), 10);
  const q2 = secondSec ? pickEvenly(paper.questions.filter((q) => q.sec === secondSec), 10) : [];
  const combined = [...q1, ...q2];
  return {
    ...paper,
    sections: paper.sections.map((s) => ({
      ...s,
      count: s.sec === firstSec ? q1.length : q2.length,
      minutes: 15,
    })),
    questions: combined,
  };
}

export type ExamGradeResult = {
  score200: number;
  pct: number;
  l100: number;
  r100: number;
  passed: boolean;
  gradeLabel: { id: string; en: string };
  gradeBadge: string;
};

export function gradeMockExam(
  exam: ExamKind,
  lCorrect: number,
  lTotal: number,
  rCorrect: number,
  rTotal: number,
): ExamGradeResult {
  const l100 = lTotal > 0 ? Math.round((lCorrect / lTotal) * 100) : 0;
  const r100 = rTotal > 0 ? Math.round((rCorrect / rTotal) * 100) : 0;
  const score200 = l100 + r100;
  const totalQ = lTotal + rTotal;
  const pct = totalQ > 0 ? Math.round(((lCorrect + rCorrect) / totalQ) * 100) : 0;

  if (exam === 'TOPIK I') {
    if (score200 >= 140) {
      return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK I · 2급', gradeLabel: { id: 'Lulus TOPIK I Level 2 (2급)', en: 'Passed TOPIK I Level 2 (2급)' } };
    }
    if (score200 >= 80) {
      return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK I · 1급', gradeLabel: { id: 'Lulus TOPIK I Level 1 (1급)', en: 'Passed TOPIK I Level 1 (1급)' } };
    }
    return { score200, pct, l100, r100, passed: false, gradeBadge: '불합격', gradeLabel: { id: 'Belum Lulus (Target ≥ 80/200)', en: 'Not Yet Passed (Need ≥ 80/200)' } };
  }

  if (exam === 'TOPIK II') {
    // Scaled out of 200 (Listening 100 + Reading 100; official TOPIK II without Writing scales proportionally)
    if (score200 >= 160) return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK II · 6급', gradeLabel: { id: 'Est. TOPIK II Level 6 (6급)', en: 'Est. TOPIK II Level 6 (6급)' } };
    if (score200 >= 130) return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK II · 5급', gradeLabel: { id: 'Est. TOPIK II Level 5 (5급)', en: 'Est. TOPIK II Level 5 (5급)' } };
    if (score200 >= 100) return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK II · 4급', gradeLabel: { id: 'Est. TOPIK II Level 4 (4급)', en: 'Est. TOPIK II Level 4 (4급)' } };
    if (score200 >= 80) return { score200, pct, l100, r100, passed: true, gradeBadge: 'TOPIK II · 3급', gradeLabel: { id: 'Est. TOPIK II Level 3 (3급)', en: 'Est. TOPIK II Level 3 (3급)' } };
    return { score200, pct, l100, r100, passed: false, gradeBadge: '불합격', gradeLabel: { id: 'Belum Lulus Lv.3 (Target ≥ 80/200)', en: 'Below Level 3 (Need ≥ 80/200)' } };
  }

  // EPS-TOPIK CBT: Official HRD Korea minimum passing threshold is 110 / 200 (55%)
  if (score200 >= 110) {
    return { score200, pct, l100, r100, passed: true, gradeBadge: 'EPS · 합격 (PASS)', gradeLabel: { id: 'Lulus EPS-TOPIK CBT! (≥ 110/200)', en: 'Passed EPS-TOPIK CBT! (≥ 110/200)' } };
  }
  return { score200, pct, l100, r100, passed: false, gradeBadge: '불합격 (FAIL)', gradeLabel: { id: 'Belum Lulus (Target ≥ 110/200)', en: 'Not Yet Passed (Need ≥ 110/200)' } };
}
