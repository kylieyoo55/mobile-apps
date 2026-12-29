// Weekly Parent Report screen (identical to Momoring ParentReportScreen, styled in Milky Pastel Sky Blue).
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { getChapter, lookupWordById } from '../data/courses';
import { canAccessParentReport } from '../lib/accessControl';
import { useNav } from '../nav';
import { useDisplayName, useStore, useSubscription } from '../store';
import { C } from '../theme';
import { TRACK_META } from '../types';
import { CTA, Card, RoundIcon, Screen } from '../ui';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function ParentReportScreen() {
  const { s } = useStore();
  const { sub, isAdmin, trialActive, trialDaysLeft } = useSubscription();
  const displayName = useDisplayName();
  const nav = useNav();
  const nl = s.nl;
  const id = nl === 'id';
  const reportUnlocked = canAccessParentReport(sub, isAdmin);

  const weekXp = s.weekXp ?? [0, 0, 0, 0, 0, 0, 0];
  const studyDays = weekXp.filter((x) => x > 0).length;
  const totalWeekXp = weekXp.reduce((a, b) => a + b, 0);
  const estMinutes = Math.max(studyDays * 5, Math.round(totalWeekXp * 0.45));
  const maxXp = Math.max(30, ...weekXp);

  const completedChapters = Object.values(s.chapterSteps).filter((n) => n >= 6).length;
  const ch = getChapter(s.track, s.currentChapter[s.track]);
  const topWords = ch.words.slice(0, 3);
  const reviewWords = s.missedWords.map((wid) => lookupWordById(wid)).filter((x): x is NonNullable<typeof x> => !!x).slice(0, 5);

  const shareText = `[Jalan Korea Weekly Report] ${displayName} (${TRACK_META[s.track].name[nl]})\n- Study days: ${studyDays}/7\n- Est. time: ${estMinutes} min\n- Weekly XP: ${totalWeekXp} XP · Streak: ${s.streak}d\n- Chapters done: ${completedChapters} · K-Drama: ${s.kdramaPassed.length}`;

  const onShare = async () => {
    if (!reportUnlocked) {
      nav.push({ name: 'pricing', reason: 'report', recommended: 'pro' });
      return;
    }
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.print();
    else await Share.share({ message: shareText });
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8 }}>
        <RoundIcon name="chevron-back" size={34} onPress={nav.back} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.text }}>
            📊 {id ? 'Laporan Belajar Mingguan' : 'Weekly Parent Report'}
          </Text>
          <Text style={{ fontSize: 12.5, color: C.sub }}>
            {displayName} · {TRACK_META[s.track].name[nl]}{isAdmin ? ` · Ch. ${s.currentChapter[s.track]}/150` : ''}
          </Text>
        </View>
        <Pressable onPress={onShare} style={{ backgroundColor: C.skySoft, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 7 }}>
          <Ionicons name={reportUnlocked ? (Platform.OS === 'web' ? 'print-outline' : 'share-outline') : 'lock-closed-outline'} size={18} color={C.skyDark} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 14 }}>
        {trialActive ? (
          <View style={{ backgroundColor: C.skySoft, borderWidth: 1, borderColor: C.skyPastel, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.skyDark }}>
              {id ? `🎁 Uji coba 7 hari aktif (D-${trialDaysLeft}) · Semua analisis terbuka` : `🎁 7-day free trial (D-${trialDaysLeft}) · Full report unlocked`}
            </Text>
          </View>
        ) : null}

        {/* KPI cards */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { label: id ? 'Hari Belajar' : 'Study Days', value: `${studyDays}/7`, sub: id ? 'minggu ini' : 'this week', icon: 'calendar-outline' as const },
            { label: id ? 'Durasi' : 'Est. Time', value: `${estMinutes}m`, sub: id ? 'perkiraan' : 'estimated', icon: 'time-outline' as const },
            { label: id ? 'XP Mingguan' : 'Weekly XP', value: `${totalWeekXp}`, sub: `${s.streak}d streak`, icon: 'flame-outline' as const },
          ].map((k) => (
            <Card key={k.label} style={{ flex: 1, padding: 14, alignItems: 'center' }}>
              <Ionicons name={k.icon} size={18} color={C.skyDark} />
              <Text style={{ fontSize: 22, fontWeight: '900', color: C.text, marginTop: 4 }}>{k.value}</Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.text }}>{k.label}</Text>
              <Text style={{ fontSize: 10.5, color: C.sub }}>{k.sub}</Text>
            </Card>
          ))}
        </View>

        {/* Mon-Sun bar chart */}
        <Card style={{ padding: 16 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 14 }}>
            {id ? 'Aktivitas Harian (XP)' : 'Daily Activity (XP)'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 110, gap: 6 }}>
            {weekXp.map((xp, idx) => {
              const pct = Math.max(8, Math.round((xp / maxXp) * 100));
              return (
                <View key={idx} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, color: C.sub, marginBottom: 4 }}>{xp > 0 ? xp : ''}</Text>
                  <View style={{ width: '72%', height: 76, justifyContent: 'flex-end', backgroundColor: C.skySoft, borderRadius: 8, overflow: 'hidden' }}>
                    <View style={{ height: `${xp > 0 ? pct : 0}%`, backgroundColor: C.sky, borderRadius: 8 }} />
                  </View>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: xp > 0 ? C.text : C.muted, marginTop: 5 }}>{DAY_LABELS[idx]}</Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Progress Breakdown & Top 3 Expressions */}
        <Card style={{ padding: 16 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 10 }}>
            {id ? 'Ringkasan Pencapaian' : 'Progress Breakdown'}
          </Text>
          {[
            { label: id ? 'Bab selesai (5+1)' : 'Chapters completed (5+1)', value: `${completedChapters}` },
            { label: id ? 'Episode K-Drama lulus' : 'K-Drama scenes passed', value: `${s.kdramaPassed.length}` },
            { label: id ? 'Tryout selesai' : 'Mock tests done', value: `${Object.keys(s.mockDone).length}` },
            { label: id ? 'Sertifikat resmi' : 'Certificates earned', value: `${s.certificates.length}` },
          ].map((row) => (
            <View key={row.label} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
              <Text style={{ fontSize: 14, color: C.text, fontWeight: '600' }}>{row.label}</Text>
              <Text style={{ fontSize: 14.5, color: C.skyDark, fontWeight: '800' }}>{row.value}</Text>
            </View>
          ))}
        </Card>

        <Card style={{ padding: 16 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 8 }}>
            🌟 {id ? 'Kosakata Utama Bab Ini' : 'Top Expressions This Chapter'}
          </Text>
          {topWords.map((w, idx) => (
            <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: idx < topWords.length - 1 ? 1 : 0, borderBottomColor: C.lineSoft }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>{idx + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.text }}>{w.ko}</Text>
                <Text style={{ fontSize: 12.5, color: C.sub }}>{w.rom} · {w.m[nl]}</Text>
              </View>
            </View>
          ))}
        </Card>

        {reviewWords.length > 0 ? (
          <Card style={{ padding: 16 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 8 }}>
              🔁 {id ? 'Perlu Diulang' : 'Needs Review'}
            </Text>
            {reviewWords.map((w) => (
              <Text key={w.id} style={{ fontSize: 14, color: C.text, paddingVertical: 4 }}>
                • {w.ko} ({w.rom}) — {w.m[nl]}
              </Text>
            ))}
          </Card>
        ) : null}

        {!reportUnlocked ? (
          <CTA label={id ? 'Buka Laporan Lengkap dengan Pro' : 'Unlock Full Report with Pro'} onPress={() => nav.push({ name: 'pricing', reason: 'report', recommended: 'pro' })} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
