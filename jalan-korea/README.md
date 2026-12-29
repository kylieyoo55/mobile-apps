# Jalan Korea (잘란 코리아) v2.0

A complete from-scratch rebuild of **Jalan Korea** powered by the Momoring UI/UX architecture, redesigned in a **Pastel Sky Blue** theme with a **3D Korean Baby Tiger** mascot.

## Highlights
- **3 Full 150-Chapter Courses (450 Chapters Total)**:
  - **General Korean (150 Chapters)**
  - **TOPIK I → II Prep (150 Chapters)**
  - **EPS-TOPIK Prep (150 Chapters)**
- **5+1 Pastel Blossom Macaron Roadmap**: 5 learning steps + 1 Chapter Test per chapter, a **20-question Check Test every 3 chapters** (Ch. 3, 6, 9, …, 147), and a **40-question Final Comprehensive Exam** at Chapter 150 with Official Certificate.
- **K-Drama Section** (migrated from Jalan Korea Conversation): 10 real-life Korean categories × 10 episodes (100 scenes) featuring Momoring's character portraits, textbook vs real Korean breakdowns, and 15-question quizzes.
- **Chapter Dialogue Avatars**: Chinese Panda face + 3D Korean Baby Tiger face.
- **Hybrid Dual Google Cloud TTS Audio**:
  - **Zone A (Ultra-accurate)**: Hangul consonants/vowels & words ≤ 3 Korean characters → `ko-KR-Wavenet-A` / `ko-KR-Standard-A`
  - **Zone B (Natural conversational)**: Dialogues, K-Drama, & sentences ≥ 4 characters → `ko-KR-Chirp3-HD-*` multi-speaker voices
- **Backend**: Firebase Auth + Cloud Firestore (`firestore.rules` included) + Google Cloud TTS.

## Quick Start
```bash
cp .env.example .env.local
npm install
npm run web
```

## Deployment
- **Live URL**: https://jalan-korea.vercel.app
- **Build Command**: `npx expo export -p web` (`dist/`)
