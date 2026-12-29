// Main tabs for Jalan Korea v2.0 (Momoring UX structure, Pastel Sky Blue theme, 6-Macaron 5+1 Winding Roadmap).
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { ExamArt } from '../art';
import { useLayoutMode } from '../components/DeviceFrame';
import { HomeTiger } from '../components/HomeTiger';
import { TrackModal } from '../components/TrackModal';
import {
  TRACK_LEVELS,
  checkpointAfterChapter,
  getChapter,
  levelOfChapter,
  lookupWordById,
  stepLabelFor,
  stepSubFor,
} from '../data/courses';
import { KDRAMA_SCENES } from '../data/kdrama';
import { listMockPapers, type ExamKind } from '../data/mockExams';
import { googleTtsOn } from '../googleTts';
import { tr } from '../i18n';
import type { ImgKey } from '../images';
import { signOut, useAuth } from '../lib/auth';
import {
  canAccessChapter,
  canAccessMockTest,
  canAccessTrack,
  planLabel,
  type PlanType,
} from '../lib/accessControl';
import { CHAPTER_NODES } from '../lib/quizEngine';
import { Tab, useNav } from '../nav';
import { playSfx } from '../sfx';
import { todayIdx, useDisplayName, useStore, useSubscription } from '../store';
import { C, shadow } from '../theme';
import { STEP_NAMES, TRACK_META, type Track } from '../types';
import { CTA, Card, ExamChip, Img, Mascot, Progress, Screen, SpeakerBtn, Tap, sayKorean, showToast, st } from '../ui';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const ROAD_MACS: ImgKey[] = ['road_mac_1', 'road_mac_2', 'road_mac_3', 'road_mac_4', 'road_mac_5', 'road_mac_6'];
const ND = Platform.OS !== 'web';

/* ---------- Bottom Tab Bar ---------- */
export function TabBar({ tab }: { tab: Tab }) {
  const { s } = useStore();
  const nav = useNav();
  const ins = useSafeAreaInsets();
  const nl = s.nl;
  const items: { k: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { k: 'learn', label: nl === 'id' ? 'Belajar' : 'Learn', icon: 'home' },
    { k: 'review', label: nl === 'id' ? 'Ulasan' : 'Review', icon: 'book' },
    { k: 'kdrama', label: 'K-Drama', icon: 'film' },
    { k: 'tryout', label: 'Tryout', icon: 'trophy' },
    { k: 'profile', label: nl === 'id' ? 'Profil' : 'Profile', icon: 'person' },
  ];
  return (
    <View style={{ backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.lineSoft, paddingBottom: Math.max(ins.bottom, 8) }}>
      <View style={{ flexDirection: 'row', width: '100%', maxWidth: 680, alignSelf: 'center' }}>
        {items.map((it) => {
          const on = it.k === tab;
          return (
            <Pressable
              key={it.k}
              onPress={() => nav.reset({ name: 'tabs', tab: it.k })}
              style={{ flex: 1, alignItems: 'center', paddingTop: 9 }}
            >
              <View style={{ position: 'absolute', top: 0, width: 44, height: 3, borderRadius: 2, backgroundColor: on ? C.skyDark : 'transparent' }} />
              <Ionicons name={it.icon} size={23} color={on ? C.skyDark : '#94A3B8'} />
              <Text style={{ fontSize: 11.5, marginTop: 3, color: on ? C.skyDark : '#94A3B8', fontWeight: on ? '700' : '500' }}>
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const Avatar = ({ name }: { name: string }) => (
  <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#E0F2FE', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: C.skyDark, fontWeight: '800', fontSize: 16 }}>{(name || 'J')[0].toUpperCase()}</Text>
  </View>
);

const HELLO_SHADOW = { textShadowColor: 'rgba(2,132,199,0.28)', textShadowRadius: 8 };
const nameSize = (name: string, w: number) =>
  Math.max(16, Math.min(30, Math.floor(w / ([...name].reduce((a, c) => a + (c.charCodeAt(0) < 0x1100 ? 0.7 : 1), 0) + 0.5))));

/* ---------- Hopping 3D Baby Tiger on active roadmap macaron ---------- */
function TigerHop() {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 500, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 500, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.delay(350),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) }] }}>
      <Img k="tiger_hop" width={82} />
    </Animated.View>
  );
}

function NodePulse({ on, children }: { on: boolean; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, v]);
  if (!on) return <>{children}</>;
  return (
    <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }] }}>
      {children}
    </Animated.View>
  );
}

/* ---------- 6-Node Multi-Session Pastel Roadmap + Circular Progress Ring + Final Reward Chest ---------- */
const ROW_H = 160;
const MAP_TOP = 104;

const NODE_PALETTE: { bg: string; ring: string; border: string; iconColor: string }[] = [
  { bg: '#E6F4FE', ring: '#5A9FD6', border: '#B8DDF8', iconColor: '#3B82C4' }, // learn_a (school)
  { bg: '#E9F8F1', ring: '#45B874', border: '#A7E6C1', iconColor: '#2E9659' }, // practice_a (barbell)
  { bg: '#EEF2FF', ring: '#6874C8', border: '#C7D2FE', iconColor: '#4F5BB8' }, // learn_b (school)
  { bg: '#FFF7E8', ring: '#F4A950', border: '#FCD9A4', iconColor: '#D48224' }, // practice_b (barbell)
  { bg: '#F3EEFC', ring: '#8B6FD4', border: '#D7C7FA', iconColor: '#6D4EC2' }, // review (shuffle)
  { bg: '#FFF0F5', ring: '#EC6A91', border: '#FBC5D6', iconColor: '#D64572' }, // story (film)
];

function CircularProgressRing({
  size,
  strokeWidth,
  progress,
  color,
  trackColor = '#DCECF8',
  children,
}: {
  size: number;
  strokeWidth: number;
  progress: number;
  color: string;
  trackColor?: string;
  children: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {clamped > 0 ? (
          <Circle
            cx={cx}
            cy={cy}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circ} ${circ}`}
            strokeDashoffset={dashOffset}
            fill="none"
            rotation={-90}
            origin={`${cx}, ${cy}`}
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

function ChapterRoadmap({
  track,
  done,
  chapterNum,
  chapterHook,
  onOpenStep,
  onClaimChest,
}: {
  track: Track;
  done: number;
  chapterNum: number;
  chapterHook: string;
  onOpenStep: (stepIdx: number) => void;
  onClaimChest: () => void;
}) {
  const { s } = useStore();
  const { width: winW } = useLayoutMode();
  const nl = s.nl;
  const [measuredW, setMeasuredW] = useState(0);
  const w = measuredW || Math.max(320, winW - 24);
  const isHangul = chapterNum <= 2;
  const chKey = `${track}:${chapterNum}`;
  const chNodesProgress = s.nodeProgress[chKey] ?? {};
  const chestClaimed = s.claimedChests.includes(chKey);
  const chestReady = done >= 6 && !chestClaimed;

  // 6 learning nodes + 1 final reward chest (total 7 stops for Ch.3..150, 6 for Hangul Ch.1..2)
  const totalStops = isHangul ? 6 : 7;
  const H = MAP_TOP + totalStops * ROW_H + 38;
  const activeIdx = done < 6 ? done : isHangul ? 5 : 6;

  const pts = Array.from({ length: totalStops }, (_, i) => ({
    x: i === 6 ? w * 0.5 : w * (i % 2 === 0 ? 0.29 : 0.71),
    y: MAP_TOP + i * ROW_H + 34,
  }));

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== measuredW) setMeasuredW(nextW);
      }}
      style={{ marginTop: 14, marginHorizontal: 12, height: H }}
    >
      {/* Subtle floating white clouds matching user roadmap mockup */}
      <Ionicons name="cloud" size={64} color="rgba(255,255,255,0.85)" style={{ position: 'absolute', left: -6, top: 220 }} />
      <Ionicons name="cloud" size={76} color="rgba(255,255,255,0.82)" style={{ position: 'absolute', right: -10, top: 400 }} />
      <Ionicons name="cloud" size={58} color="rgba(255,255,255,0.85)" style={{ position: 'absolute', left: -4, bottom: 185 }} />

      {w > 0 ? (
        <Svg width={w} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
          {pts.slice(0, -1).map((p, i) => {
            const q = pts[i + 1];
            const mx = (p.x + q.x) / 2;
            const lit = i < done;
            return (
              <Path
                key={i}
                d={`M${p.x} ${p.y} C${mx} ${p.y} ${mx} ${q.y} ${q.x} ${q.y}`}
                stroke={lit ? '#8BC6F2' : '#DCECF8'}
                strokeWidth={5.5}
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </Svg>
      ) : null}

      {w > 0
        ? CHAPTER_NODES.map((nodeSpec, i) => {
            const totalSessions = isHangul ? 1 : nodeSpec.sessions;
            const storedDone = chNodesProgress[i]?.completedSessions ?? 0;
            const isDone = i < done || storedDone >= totalSessions;
            const completedSessions = isDone ? totalSessions : Math.min(totalSessions, storedDone);
            const ringRatio = totalSessions > 0 ? completedSessions / totalSessions : 0;
            const current = i === activeIdx;
            const locked = i > done;
            const palette = NODE_PALETTE[i] ?? NODE_PALETTE[0];

            return (
              <Tap
                key={nodeSpec.type}
                onPress={locked ? undefined : () => onOpenStep(i)}
                style={{ position: 'absolute', top: pts[i].y - 58, left: pts[i].x - 94, width: 188, alignItems: 'center' }}
              >
                <NodePulse on={current}>
                  <View style={{ opacity: locked ? 0.52 : 1, alignItems: 'center', justifyContent: 'center' }}>
                    {isHangul ? (
                      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                        <Img k={ROAD_MACS[i]} width={i === 5 ? 144 : 134} />
                      </View>
                    ) : (
                      <CircularProgressRing
                        size={104}
                        strokeWidth={7}
                        progress={isDone ? 1 : ringRatio}
                        color={isDone ? C.green : palette.ring}
                        trackColor={locked ? '#E6EFF7' : '#D9ECFB'}
                      >
                        <View
                          style={{
                            width: 82,
                            height: 82,
                            borderRadius: 41,
                            backgroundColor: isDone ? C.greenBg : current ? '#FFFFFF' : palette.bg,
                            borderWidth: 2.5,
                            borderColor: isDone ? C.greenLine : current ? palette.ring : palette.border,
                            alignItems: 'center',
                            justifyContent: 'center',
                            ...shadow,
                          }}
                        >
                          <Ionicons
                            name={nodeSpec.icon}
                            size={34}
                            color={isDone ? C.green : locked ? C.muted : palette.iconColor}
                          />
                        </View>
                      </CircularProgressRing>
                    )}

                    {/* Multi-session fraction pill (e.g. 1/2, 2/2) or checkmark */}
                    {isDone ? (
                      <View
                        style={{
                          position: 'absolute',
                          right: isHangul ? 2 : 2,
                          bottom: isHangul ? 2 : 2,
                          backgroundColor: '#fff',
                          borderRadius: 14,
                          padding: 1,
                        }}
                      >
                        <Ionicons name="checkmark-circle" size={26} color={C.green} />
                      </View>
                    ) : locked ? (
                      <View
                        style={{
                          position: 'absolute', right: 4, bottom: 4, width: 26, height: 26, borderRadius: 13,
                          backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow,
                        }}
                      >
                        <Ionicons name="lock-closed" size={14} color={C.muted} />
                      </View>
                    ) : !isHangul ? (
                      <View
                        style={{
                          position: 'absolute',
                          right: -2,
                          bottom: 2,
                          backgroundColor: current ? palette.ring : '#fff',
                          borderWidth: 1.5,
                          borderColor: palette.ring,
                          borderRadius: 11,
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          ...shadow,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: current ? '#fff' : palette.iconColor }}>
                          {completedSessions}/{totalSessions}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </NodePulse>

                {current ? (
                  <View pointerEvents="none" style={{ position: 'absolute', top: -64, left: (188 - 82) / 2 }}>
                    <TigerHop />
                  </View>
                ) : null}

                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 13.5, fontWeight: current || i === 5 ? '800' : '700',
                    color: current ? C.skyDark : locked ? C.muted : C.text, textAlign: 'center', marginTop: 6,
                  }}
                >
                  {i + 1}. {stepLabelFor(chapterNum, i, nl) || nodeSpec.title[nl] || STEP_NAMES[i][nl]}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.sub, textAlign: 'center', marginTop: 1 }}>
                  {isHangul
                    ? stepSubFor(chapterNum, i, nl) || chapterHook
                    : `${nodeSpec.sub[nl]} · ${totalSessions} ${nl === 'id' ? 'sesi' : totalSessions > 1 ? 'sessions' : 'session'}`}
                </Text>
              </Tap>
            );
          })
        : null}

      {/* Final Chapter Reward Chest (Node 7) for Chapters 3..150 */}
      {w > 0 && !isHangul ? (
        <Tap
          onPress={done < 6 ? undefined : onClaimChest}
          style={{ position: 'absolute', top: pts[6].y - 54, left: pts[6].x - 98, width: 196, alignItems: 'center' }}
        >
          <NodePulse on={chestReady}>
            <View
              style={{
                width: 92,
                height: 92,
                borderRadius: 26,
                backgroundColor: chestClaimed ? C.greenBg : chestReady ? '#FEF3C7' : '#F1F5F9',
                borderWidth: 3,
                borderColor: chestClaimed ? C.green : chestReady ? '#F59E0B' : '#CBD5E1',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: done < 6 ? 0.6 : 1,
                ...shadow,
              }}
            >
              <Ionicons
                name={chestClaimed ? 'checkmark-done-circle' : 'gift'}
                size={40}
                color={chestClaimed ? C.green : chestReady ? '#D97706' : C.muted}
              />
              {chestReady ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -10,
                    backgroundColor: '#F59E0B',
                    borderRadius: 10,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#fff' }}>+50 XP</Text>
                </View>
              ) : null}
            </View>
          </NodePulse>
          {chestReady ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: -66, left: (196 - 82) / 2 }}>
              <TigerHop />
            </View>
          ) : null}
          <Text
            numberOfLines={1}
            style={{
              fontSize: 13.5,
              fontWeight: '800',
              color: chestClaimed ? C.green : chestReady ? '#B45309' : C.muted,
              textAlign: 'center',
              marginTop: 7,
            }}
          >
            {chestClaimed
              ? (nl === 'id' ? 'Hadiah Bab Diklaim!' : 'Chapter Chest Claimed!')
              : (nl === 'id' ? 'Kotak Hadiah Akhir' : 'Chapter Reward Chest')}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.sub, textAlign: 'center' }}>
            {chestClaimed
              ? (nl === 'id' ? 'Selesai 6/6 node' : 'All 6 nodes mastered')
              : done >= 6
                ? (nl === 'id' ? 'Ketuk untuk klaim +50 XP!' : 'Tap to claim +50 Bonus XP!')
                : (nl === 'id' ? 'Selesaikan 6 node untuk membuka' : 'Finish all 6 nodes to unlock')}
          </Text>
        </Tap>
      ) : null}
    </View>
  );
}

/* ---------- Level-Organized Horizontal Strip (Momoring-style CEFR & Exam Levels) ---------- */
function ChapterStrip({ track }: { track: Track }) {
  const { s, setTrackChapter } = useStore();
  const { sub, isAdmin, bypassAdmin, plan } = useSubscription();
  const nav = useNav();
  const nl = s.nl;
  const activeCh = s.currentChapter[track];
  const unlocked = s.unlockedChapter[track];
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const levels = TRACK_LEVELS[track];
  const [lvIdx, setLvIdx] = useState(() => levelOfChapter(track, activeCh).idx);
  useEffect(() => { setLvIdx(levelOfChapter(track, activeCh).idx); }, [activeCh, track]);

  const activeLevel = levels[lvIdx] ?? levels[0];
  const chapters = useMemo(
    () => Array.from({ length: activeLevel.to - activeLevel.from + 1 }, (_, k) => activeLevel.from + k),
    [activeLevel.from, activeLevel.to],
  );

  return (
    <View style={{ marginTop: 18 }}>
      <View style={{ paddingHorizontal: 18 }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>
          {nl === 'id' ? `Kurikulum per Level · ${TRACK_META[track].name.id}` : `Levels · ${TRACK_META[track].name.en}`}
        </Text>
      </View>

      {/* Level filter pills (Starter / Beginner / Pre-Intermediate / Intermediate / Upper-Int / Advanced / Master or TOPIK Lv.1-6) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 7, paddingTop: 10 }}>
        {levels.map((lv, idx) => {
          const on = idx === lvIdx;
          return (
            <Pressable
              key={lv.idx}
              onPress={() => setLvIdx(idx)}
              style={{
                paddingHorizontal: 13, paddingVertical: 7, borderRadius: 14,
                backgroundColor: on ? C.skyDark : '#fff', borderWidth: 1, borderColor: on ? C.skyDark : C.line,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: on ? '#fff' : C.sub }}>
                {lv.short[nl]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Active Level Summary Pill (chapter count range shown ONLY to admin kylieyoo55@gmail.com) */}
      <View style={{ paddingHorizontal: 18, paddingTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: C.skyDark }}>
          {activeLevel.label[nl]} · {activeLevel.cefr}
        </Text>
        {isAdmin ? (
          <Text style={{ fontSize: 11.5, color: C.muted, fontWeight: '600', marginLeft: 8 }}>
            {nl === 'id' ? `Bab ${activeLevel.from}–${activeLevel.to}` : `Ch. ${activeLevel.from}–${activeLevel.to}`}
          </Text>
        ) : null}
      </View>

      <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
        {chapters.map((num) => {
          const ch = getChapter(track, num);
          const steps = s.chapterSteps[`${track}:${num}`] ?? 0;
          const isCur = num === activeCh;
          const isDone = steps >= 6;
          const planOk = canAccessChapter(sub, num, track, isAdmin);
          const gateLocked = !bypassAdmin && num > unlocked;
          const cp = checkpointAfterChapter(track, num);
          const cpPassed = cp ? s.checkpointsPassed.includes(cp.id) : false;

          return (
            <React.Fragment key={num}>
              <Tap
                onPress={() => {
                  if (!planOk) {
                    nav.push({ name: 'pricing', reason: 'node', recommended: plan === 'free' ? 'pro' : 'plus' });
                    return;
                  }
                  if (gateLocked) {
                    showToast(
                      nl === 'id'
                        ? `Lulus Ujian Bab ${unlocked} (20 soal, maks. 3 salah) untuk membuka Bab ${num}!`
                        : `Pass Chapter ${unlocked} Test (20 Qs, ≤3 wrong) to unlock Chapter ${num}!`,
                    );
                    return;
                  }
                  setTrackChapter(track, num);
                }}
              >
                <View
                  style={{
                    width: 152, padding: 12, borderRadius: 16,
                    backgroundColor: isCur ? C.sky : '#fff',
                    borderWidth: 1.5, borderColor: isCur ? C.sky : isDone ? C.greenLine : C.line,
                    opacity: planOk && !gateLocked ? 1 : 0.68,
                    ...shadow,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: isCur ? '#F2F9FF' : C.skyDark }}>
                      {nl === 'id' ? `Bab ${num}` : `Chapter ${num}`}
                    </Text>
                    {!planOk || gateLocked ? (
                      <Ionicons name="lock-closed" size={14} color={isCur ? '#E0F2FE' : C.muted} />
                    ) : isDone ? (
                      <Ionicons name="checkmark-circle" size={16} color={isCur ? '#fff' : C.green} />
                    ) : (
                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: isCur ? '#BAE6FD' : C.sub }}>{steps}/6</Text>
                    )}
                  </View>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '800', color: isCur ? '#fff' : C.text, marginTop: 4 }}>
                    {ch.hook}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 11.5, color: isCur ? '#E0F2FE' : C.sub, marginTop: 3 }}>
                    {ch.title[nl]}
                  </Text>
                </View>
              </Tap>

              {/* Inline 3-Chapter Check Test card (Ch. 3, 6, 9, ..., 147) & Ch. 150 Final Comprehensive Exam */}
              {cp ? (
                <Tap
                  onPress={() => {
                    if (!planOk) {
                      nav.push({ name: 'pricing', reason: 'node', recommended: plan === 'free' ? 'pro' : 'plus' });
                      return;
                    }
                    nav.push({ name: 'checkpoint', checkpointId: cp.id });
                  }}
                >
                  <View
                    style={{
                      width: cp.kind === 'final' ? 168 : 136,
                      padding: 12, borderRadius: 16, justifyContent: 'center',
                      backgroundColor: cp.kind === 'final' ? '#FEF3C7' : cpPassed ? C.greenBg : C.skySoft,
                      borderWidth: 2, borderColor: cp.kind === 'final' ? '#F59E0B' : cpPassed ? C.green : C.sky,
                      ...shadow,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Ionicons
                        name={cp.kind === 'final' ? 'ribbon' : cpPassed ? 'checkmark-circle' : 'school'}
                        size={17}
                        color={cp.kind === 'final' ? '#B45309' : cpPassed ? C.green : C.skyDark}
                      />
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: cp.kind === 'final' ? '#B45309' : C.skyDark }}>
                        {cp.kind === 'final' ? (nl === 'id' ? 'UJIAN FINAL' : 'FINAL EXAM') : (nl === 'id' ? 'TES 3 BAB' : '3-CH TEST')}
                      </Text>
                    </View>
                    <Text numberOfLines={2} style={{ fontSize: 13.5, fontWeight: '800', color: C.text, marginTop: 5 }}>
                      {cp.title[nl]}
                    </Text>
                    <Text style={{ fontSize: 11, color: C.sub, marginTop: 3 }}>
                      {cp.size} {nl === 'id' ? 'soal' : 'questions'}
                    </Text>
                  </View>
                </Tap>
              ) : null}
            </React.Fragment>
          );
        })}
      </ScrollView>
    </View>
  );
}

/* ---------- 1. Learn Tab (Home Screen) ---------- */
export function HomeScreen() {
  const displayName = useDisplayName();
  const { s, set, claimChapterChest } = useStore();
  const { sub, isAdmin, plan, trialActive, trialDaysLeft } = useSubscription();
  const nav = useNav();
  const ins = useSafeAreaInsets();
  const { isTablet } = useLayoutMode();
  const [heroW, setHeroW] = useState(0);
  const [trackOpen, setTrackOpen] = useState(false);

  const nl = s.nl;
  const track = s.track;
  const chNum = s.currentChapter[track];
  const ch = getChapter(track, chNum);
  const chKey = `${track}:${chNum}`;
  const done = s.chapterSteps[chKey] ?? 0;
  const chNodesProgress = s.nodeProgress[chKey] ?? {};
  const isHangul = chNum <= 2;
  const totalChapterSessions = isHangul ? 6 : CHAPTER_NODES.reduce((sum, n) => sum + n.sessions, 0);
  const doneChapterSessions = isHangul
    ? done
    : CHAPTER_NODES.reduce((sum, n, idx) => {
        if (idx < done) return sum + n.sessions;
        return sum + Math.min(n.sessions, chNodesProgress[idx]?.completedSessions ?? 0);
      }, 0);
  const chestClaimed = s.claimedChests.includes(chKey);
  const chestReady = !isHangul && done >= 6 && !chestClaimed;
  const chPlanOk = canAccessChapter(sub, chNum, track, isAdmin);
  const cp = checkpointAfterChapter(track, chNum);
  const cpReady = !!cp && done >= 6 && !s.checkpointsPassed.includes(cp.id);
  const t = todayIdx();

  const openStepGated = (stepIdx: number) => {
    if (!chPlanOk) {
      nav.push({ name: 'pricing', reason: 'node', recommended: plan === 'free' ? 'pro' : 'plus' });
      return;
    }
    nav.push({ name: 'lesson', track, chapter: chNum, step: stepIdx });
  };

  const handleClaimChest = () => {
    if (done < 6) return;
    if (claimChapterChest(track, chNum, 50)) {
      playSfx('perfect', s.sound);
      showToast(
        nl === 'id'
          ? `🎁 Kotak Hadiah Bab ${chNum} terbuka! +50 Bonus XP!`
          : `🎁 Chapter ${chNum} Reward Chest opened! +50 Bonus XP!`,
      );
    }
  };

  const switchTrackGated = (target: Track) => {
    if (!canAccessTrack(sub, target, isAdmin)) {
      nav.push({ name: 'pricing', reason: 'track', recommended: 'plus' });
      return;
    }
    set({ track: target });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        {/* Pastel Sky Blue Hero Header with BIG Convenience Store Tiger */}
        <LinearGradient colors={[C.headerFrom, C.headerTo]} style={{ paddingTop: ins.top, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' }}>
          <View onLayout={(e) => setHeroW(e.nativeEvent.layout.width)} style={{ width: '100%', height: isTablet ? 268 : 232 }}>
            {heroW > 0 ? (
              <View style={{ position: 'absolute', right: isTablet ? 24 : 10, bottom: -8 }}>
                <HomeTiger space={heroW} heroH={isTablet ? 268 : 232} />
              </View>
            ) : null}
          </View>
          <LinearGradient colors={['rgba(138,197,240,0)', 'rgba(110,179,232,0.28)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 46 }} />

          {/* Top bar */}
          <View style={{ position: 'absolute', top: ins.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.32)', borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5 }}>
              <Ionicons name="flame" size={15} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '800', marginLeft: 4, fontSize: 15 }}>{s.streak}</Text>
            </View>
            <Avatar name={displayName} />
          </View>

          {/* Left greeting */}
          <View pointerEvents="none" style={{ position: 'absolute', left: isTablet ? 28 : 20, bottom: isTablet ? 48 : 42, width: Math.max(0, heroW * 0.52 - 16) }}>
            <Text numberOfLines={1} style={{ color: '#fff', fontSize: nameSize('안녕하세요,', heroW * 0.5 - 16), fontWeight: '800', ...HELLO_SHADOW }}>
              안녕하세요,
            </Text>
            <Text numberOfLines={1} style={{ color: '#fff', fontSize: nameSize(`${displayName}!`, heroW * 0.5 - 16), fontWeight: '800', ...HELLO_SHADOW }}>
              {displayName}!
            </Text>
          </View>
        </LinearGradient>

        {/* Streak & Daily Goal cards */}
        <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginTop: -18 }}>
          <Card style={{ flex: 1, marginRight: 5, padding: 12 }}>
            <Text style={{ fontWeight: '700', color: C.text, fontSize: 14 }}>🔥 {s.streak}-day streak</Text>
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              {DAYS.map((d, i) => (
                <View key={i} style={{ alignItems: 'center', marginRight: 7 }}>
                  <Text style={{ fontSize: 10.5, color: C.sub }}>{d}</Text>
                  <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 4, backgroundColor: i <= t && i > t - s.streak ? C.skyDark : C.dotOff }} />
                </View>
              ))}
            </View>
          </Card>
          <Card style={{ flex: 1, marginLeft: 5, padding: 12 }}>
            <Text style={{ fontWeight: '700', color: C.text, fontSize: 14 }}>🎯 Daily Goal ({s.weekXp[t]} XP)</Text>
            <Progress value={Math.min(1, s.weekXp[t] / 100)} style={{ marginTop: 11 }} />
          </Card>
        </View>

        {/* 7-day Reverse Trial badge banner (identical to Momoring, in Milky Pastel Sky Blue) */}
        {trialActive ? (
          <Pressable onPress={() => nav.push({ name: 'pricing', reason: 'upgrade', recommended: 'pro' })} style={{ marginHorizontal: 16, marginTop: 12 }}>
            <View style={{ backgroundColor: C.skySoft, borderWidth: 1, borderColor: C.skyPastel, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, marginRight: 8 }}>🎁</Text>
              <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: C.skyDark, lineHeight: 17 }}>
                {nl === 'id'
                  ? `Uji Coba Pro Gratis D-${trialDaysLeft} · Akses penuh tanpa kartu kredit`
                  : `Pro Free Trial D-${trialDaysLeft} · Full access, no card required`}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={C.skyDark} />
            </View>
          </Pressable>
        ) : null}

        {/* Active Course & Chapter Card (with quick Hangul Starter Lab pill) */}
        <Card style={{ marginHorizontal: 16, marginTop: 14, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: C.skyDark }}>
                  {levelOfChapter(track, chNum).short[nl]} · {nl === 'id' ? `Bab ${chNum}` : `Ch. ${chNum}`}
                </Text>
                <Pressable
                  onPress={() => nav.push({ name: 'hangul' })}
                  style={({ pressed }) => ({
                    borderRadius: 999,
                    overflow: 'hidden',
                    opacity: pressed ? 0.85 : 1,
                    shadowColor: '#F97316',
                    shadowOpacity: 0.32,
                    shadowRadius: 6,
                    shadowOffset: { width: 0, height: 3 },
                    elevation: 4,
                  })}
                >
                  <LinearGradient
                    colors={['#FF8A3D', '#FF5B6B']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 11,
                      paddingVertical: 4.5,
                      borderRadius: 999,
                      gap: 4,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '900', color: '#fff', letterSpacing: 0.2 }}>
                      가 {nl === 'id' ? 'Lab Hangul' : 'Hangul Lab'}
                    </Text>
                    <Ionicons name="chevron-forward" size={12.5} color="#fff" />
                  </LinearGradient>
                </Pressable>
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginTop: 3 }}>{ch.hook}</Text>
              <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{ch.title[nl]}</Text>
            </View>
            <Pressable
              onPress={() => setTrackOpen(true)}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.skySoft, borderRadius: 11, paddingHorizontal: 10, paddingVertical: 6, marginLeft: 8 }}
            >
              <Text style={{ color: C.skyDark, fontWeight: '700', fontSize: 12, marginRight: 4 }}>
                {nl === 'id' ? 'Ganti' : 'Switch'}
              </Text>
              <Ionicons name="swap-horizontal" size={13} color={C.skyDark} />
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, marginBottom: 12 }}>
            <Progress value={doneChapterSessions / Math.max(1, totalChapterSessions)} style={{ flex: 1 }} />
            <Text style={{ marginLeft: 8, color: C.sub, fontSize: 12.5, fontWeight: '700' }}>
              {isHangul ? `${done}/6` : `${doneChapterSessions}/${totalChapterSessions} ${nl === 'id' ? 'sesi' : 'sessions'}`}
            </Text>
          </View>

          {chestReady ? (
            <CTA
              label={nl === 'id' ? '🎁 Klaim Kotak Hadiah (+50 XP)' : '🎁 Claim Chapter Chest (+50 XP)'}
              icon="gift"
              onPress={handleClaimChest}
            />
          ) : cpReady && cp ? (
            <CTA
              label={cp.kind === 'final' ? tr('finalExamReady', nl) : `${tr('miniTestReady', nl)} (${cp.title[nl]})`}
              icon="school"
              onPress={() => {
                if (!chPlanOk) {
                  nav.push({ name: 'pricing', reason: 'node', recommended: plan === 'free' ? 'pro' : 'plus' });
                  return;
                }
                nav.push({ name: 'checkpoint', checkpointId: cp.id });
              }}
            />
          ) : (
            <CTA
              label={
                !chPlanOk
                  ? (nl === 'id' ? '👑 Buka Bab Ini dengan Pro' : '👑 Unlock Chapter with Pro')
                  : done < 6 && doneChapterSessions > 0
                    ? `${tr('continueLearning', nl)} · ${CHAPTER_NODES[done]?.title[nl] ?? `Node ${done + 1}`}`
                    : tr('startLearning', nl)
              }
              icon={chPlanOk ? 'play' : 'lock-closed'}
              onPress={() => openStepGated(done >= 6 ? 0 : done)}
            />
          )}
        </Card>

        {/* Winding 6-Node Multi-Session Roadmap + Circular Progress Rings + Reward Chest */}
        <ChapterRoadmap
          track={track}
          done={done}
          chapterNum={chNum}
          chapterHook={ch.hook}
          onOpenStep={openStepGated}
          onClaimChest={handleClaimChest}
        />

        {/* 150-Chapter Strip + 3-Chapter Check Tests + Ch.150 Final Exam */}
        <ChapterStrip track={track} />

        {/* Horizontal Switch Track Card: [Mascot] | [Change to Exam + Title + compact logo pills] | [Right Arrow] */}
        {track === 'general' ? (
          <Card style={{ marginHorizontal: 16, marginTop: 14, paddingVertical: 14, paddingHorizontal: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable onPress={() => setTrackOpen(true)} style={{ width: 68, height: 60, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Mascot k="tiger_study" width={64} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Pressable onPress={() => setTrackOpen(true)}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.skyDark }}>
                    {nl === 'id' ? 'Ganti ke Ujian' : 'Change to Exam'}
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, marginTop: 1 }}>
                    {nl === 'id' ? 'Persiapan Ujian' : 'Exam Prep'}
                  </Text>
                </Pressable>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 6, flexWrap: 'wrap' }}>
                  <Pressable
                    onPress={() => switchTrackGated('topik')}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#C7D2FE',
                      borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4,
                    }}
                  >
                    <Ionicons name="school" size={12.5} color="#4F46E5" style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#4F46E5' }}>TOPIK</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => switchTrackGated('eps')}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: '#E6F7F4', borderWidth: 1, borderColor: '#99F6E4',
                      borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4,
                    }}
                  >
                    <Ionicons name="briefcase" size={12.5} color="#0F766E" style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0F766E' }}>EPS-TOPIK</Text>
                  </Pressable>
                </View>
              </View>
              <Pressable
                onPress={() => setTrackOpen(true)}
                style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
              >
                <Ionicons name="swap-horizontal" size={20} color={C.skyDark} />
              </Pressable>
            </View>
          </Card>
        ) : (
          <Card style={{ marginHorizontal: 16, marginTop: 14, paddingVertical: 14, paddingHorizontal: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable onPress={() => switchTrackGated('general')} style={{ width: 68, height: 60, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Mascot k="tiger_study" width={64} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Pressable onPress={() => switchTrackGated('general')}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.skyDark }}>
                    {nl === 'id' ? 'Ganti ke Umum' : 'Change to General'}
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, marginTop: 1 }}>
                    {nl === 'id' ? 'General Hangul' : 'General Korean'}
                  </Text>
                </Pressable>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 6, flexWrap: 'wrap' }}>
                  <Pressable
                    onPress={() => switchTrackGated('general')}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: C.skySoft, borderWidth: 1, borderColor: C.skyPastel,
                      borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4,
                    }}
                  >
                    <Ionicons name="book" size={12.5} color={C.skyDark} style={{ marginRight: 4 }} />
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                      {nl === 'id' ? 'Starter → Master' : 'Starter → Master'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => switchTrackGated(track === 'topik' ? 'eps' : 'topik')}
                    style={{
                      flexDirection: 'row', alignItems: 'center',
                      backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: C.line,
                      borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4,
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.sub }}>
                      {track === 'topik' ? 'EPS-TOPIK →' : 'TOPIK →'}
                    </Text>
                  </Pressable>
                </View>
              </View>
              <Pressable
                onPress={() => switchTrackGated('general')}
                style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.skySoft, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}
              >
                <Ionicons name="swap-horizontal" size={20} color={C.skyDark} />
              </Pressable>
            </View>
          </Card>
        )}
      </ScrollView>

      <TrackModal visible={trackOpen} onClose={() => setTrackOpen(false)} />
      <TabBar tab="learn" />
    </View>
  );
}

/* ---------- 2. Review Tab ---------- */
export function ReviewScreen() {
  const { s } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const ch = getChapter(s.track, s.currentChapter[s.track]);
  const missedList = s.missedWords.map((id) => lookupWordById(id)).filter((x): x is NonNullable<typeof x> => !!x);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
        <Text style={[st.h1, { textAlign: 'left' }]}>{tr('reviewTitle', nl)}</Text>
        <Text style={[st.h1sub, { textAlign: 'left' }]}>{tr('reviewSub', nl)}</Text>

        <Card style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', padding: 14 }}>
          <Mascot k="tiger_wave" width={92} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ fontSize: 32, fontWeight: '800', color: C.skyDark }}>{missedList.length}</Text>
            <Text style={{ color: C.sub, fontSize: 14 }}>{tr('wordsToReview', nl)}</Text>
          </View>
        </Card>

        {missedList.length === 0 ? (
          <Card style={{ marginTop: 14, padding: 16 }}>
            <Text style={{ color: C.sub, lineHeight: 20 }}>{tr('reviewEmpty', nl)}</Text>
          </Card>
        ) : (
          <View style={{ marginTop: 14 }}>
            {missedList.map((w) => (
              <Card key={w.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 19, fontWeight: '800', color: C.text }}>{w.ko}</Text>
                  <Text style={{ fontSize: 12.5, color: C.skyDark }}>{w.rom}</Text>
                  <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{w.m[nl]}</Text>
                </View>
                <SpeakerBtn onPress={() => sayKorean(w.ko)} size={38} />
              </Card>
            ))}
            <CTA label={tr('startReview', nl)} onPress={() => nav.push({ name: 'reviewQuiz' })} style={{ marginTop: 6 }} />
          </View>
        )}

        <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, marginTop: 22, marginBottom: 10 }}>
          {tr('allLearned', nl)} ({nl === 'id' ? `Bab ${ch.num}` : `Ch. ${ch.num}`})
        </Text>
        {ch.words.map((w) => (
          <Card key={w.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: '800', color: C.text }}>{w.ko}</Text>
              <Text style={{ fontSize: 12.5, color: C.skyDark }}>{w.rom}</Text>
              <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 2 }}>{w.m[nl]}</Text>
            </View>
            <SpeakerBtn onPress={() => sayKorean(w.ko)} size={38} />
          </Card>
        ))}
      </ScrollView>
      <TabBar tab="review" />
    </Screen>
  );
}

/* ---------- 3. Tryout Tab (Authentic Official-Format TOPIK I, TOPIK II & EPS-TOPIK CBT Papers) ---------- */
const EXAMS: ExamKind[] = ['TOPIK I', 'TOPIK II', 'EPS-TOPIK'];
const EXAM_COLOR: Record<ExamKind, string> = { 'TOPIK I': 'sky', 'TOPIK II': 'indigo', 'EPS-TOPIK': 'teal' };

const EXAM_SPECS: Record<ExamKind, { badge: { id: string; en: string }; detail: { id: string; en: string }; passScore: number }> = {
  'TOPIK I': {
    badge: { id: 'Format Resmi NIIED · 1–2급', en: 'Official NIIED Format · Lv. 1–2' },
    detail: {
      id: '30 Mendengar (40 mnt) + 40 Membaca (60 mnt) · Total 200 poin · 1급 ≥ 80 · 2급 ≥ 140 · Audio maks. 2x putar',
      en: '30 Listening (40 min) + 40 Reading (60 min) · 200 pts · Lv.1 ≥ 80 · Lv.2 ≥ 140 · Max 2 audio plays',
    },
    passScore: 80,
  },
  'TOPIK II': {
    badge: { id: 'Format Resmi NIIED · 3–6급', en: 'Official NIIED Format · Lv. 3–6' },
    detail: {
      id: 'Mendengar + Membaca (tata bahasa, grafik, urutan (가)-(라), tajuk berita, sikap penulis) · Skala 200 poin (3~6급)',
      en: 'Listening + Reading (grammar, charts, (가)-(라) order, headlines, author tone) · 200-pt scale (Lv. 3–6)',
    },
    passScore: 80,
  },
  'EPS-TOPIK': {
    badge: { id: 'Format Resmi HRD Korea CBT', en: 'Official HRD Korea CBT' },
    detail: {
      id: '20 Membaca (25 mnt) + 20 Mendengar (25 mnt) · Rambu K3, slip gaji, aturan pabrik · Lulus ≥ 110 / 200 poin',
      en: '20 Reading (25 min) + 20 Listening (25 min) · Safety signs, payslips & factory audio · Pass ≥ 110 / 200 pts',
    },
    passScore: 110,
  },
};

export function TryoutScreen() {
  const { s } = useStore();
  const { sub, isAdmin, plan } = useSubscription();
  const nav = useNav();
  const nl = s.nl;
  const [exam, setExam] = useState<ExamKind>(s.track === 'eps' ? 'EPS-TOPIK' : 'TOPIK I');

  const papers = useMemo(() => listMockPapers(exam), [exam]);
  const spec = EXAM_SPECS[exam];
  const doneCount = papers.filter((p) => s.mockDone[`${exam}:${p.setNum}`] !== undefined).length;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
        <Text style={[st.h1, { textAlign: 'left' }]}>{tr('tryoutTitle', nl)}</Text>
        <Text style={[st.h1sub, { textAlign: 'left' }]}>{tr('tryoutSub', nl)}</Text>

        <Card style={{ marginTop: 52 }}>
          <ExamArt />
          <View style={{ padding: 14 }}>
            <Text style={{ fontSize: 17.5, fontWeight: '800', color: C.text }}>
              {nl === 'id' ? 'Pilih Ujian Simulasi Resmi' : 'Choose Official Mock Exam'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {EXAMS.map((e) => (
                <ExamChip key={e} label={e} color={EXAM_COLOR[e]} active={exam === e} onPress={() => setExam(e)} />
              ))}
            </View>
            <View style={{ marginTop: 12, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 11, borderWidth: 1, borderColor: C.line }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.skyDark }}>{spec.badge[nl]}</Text>
              <Text style={{ fontSize: 12, color: C.sub, marginTop: 3, lineHeight: 18 }}>{spec.detail[nl]}</Text>
            </View>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, marginBottom: 4 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.text }}>
              {exam} · {nl === 'id' ? 'Paket Soal Resmi CBT' : 'Official CBT Exam Papers'}
            </Text>
            <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
              {nl === 'id'
                ? 'Timer asli · Peta OMR · Audio 2 suara (maks. 2x) · Transkrip & pembahasan'
                : 'Real timer · OMR grid · Dual-voice audio (max 2x) · Transcripts & explanations'}
            </Text>
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>{doneCount}/{papers.length}</Text>
        </View>

        {papers.map((paper) => {
          const score = s.mockDone[`${exam}:${paper.setNum}`];
          const passed = score !== undefined && score >= spec.passScore;
          const mockOk = canAccessMockTest(sub, paper.setNum, isAdmin);
          const totalMin = paper.sections.reduce((acc, sec) => acc + sec.minutes, 0);
          return (
            <Pressable
              key={paper.setNum}
              onPress={() =>
                mockOk
                  ? nav.push({ name: 'mock', exam, setNum: paper.setNum })
                  : nav.push({ name: 'pricing', reason: 'mock', recommended: plan === 'free' ? 'pro' : 'plus' })
              }
            >
              <Card style={{ marginTop: 10, padding: 14, flexDirection: 'row', alignItems: 'center', opacity: mockOk ? 1 : 0.72 }}>
                <View
                  style={{
                    width: 46, height: 46, borderRadius: 13,
                    backgroundColor: !mockOk ? '#F1F5F9' : passed ? C.greenBg : C.skySoft,
                    alignItems: 'center', justifyContent: 'center', marginRight: 12,
                  }}
                >
                  {!mockOk ? (
                    <Ionicons name="lock-closed" size={19} color={C.muted} />
                  ) : passed ? (
                    <Ionicons name="checkmark-circle" size={23} color={C.green} />
                  ) : (
                    <Text style={{ fontSize: 16, fontWeight: '900', color: C.skyDark }}>{paper.setNum}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <View style={{ backgroundColor: paper.setNum === 1 ? '#FEF3C7' : C.skySoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99 }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: paper.setNum === 1 ? '#B45309' : C.skyDark }}>
                        {paper.levelTag[nl]}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: C.muted }}>
                      {paper.questions.length} {nl === 'id' ? 'soal' : 'Qs'} · {totalMin}m
                    </Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginTop: 4 }}>
                    {paper.title[nl]}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 12, color: C.sub, marginTop: 2, lineHeight: 17 }}>
                    {!mockOk
                      ? (nl === 'id' ? 'Upgrade Pro/Plus untuk membuka paket ujian ini' : 'Upgrade to Pro/Plus to unlock this exam paper')
                      : score !== undefined
                        ? `${nl === 'id' ? 'Skor terbaik' : 'Best score'}: ${score} / 200 · ${paper.subtitle[nl]}`
                        : paper.subtitle[nl]}
                  </Text>
                </View>
                <Ionicons name={mockOk ? 'chevron-forward' : 'lock-closed'} size={18} color={C.muted} style={{ marginLeft: 6 }} />
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
      <TabBar tab="tryout" />
    </Screen>
  );
}

/* ---------- 4. Profile Tab ---------- */
export function ProfileScreen() {
  const { s, set, reset } = useStore();
  const { session, isAdmin } = useAuth();
  const { sub, setSub, plan, trialActive, trialDaysLeft } = useSubscription();
  const displayName = useDisplayName();
  const nav = useNav();
  const nl = s.nl;
  const [trackOpen, setTrackOpen] = useState(false);

  const completedChapters = Object.values(s.chapterSteps).filter((n) => n >= 6).length;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
        <Text style={[st.h1, { textAlign: 'left' }]}>{tr('profileTitle', nl)}</Text>

        <Card style={{ marginTop: 14, padding: 18, flexDirection: 'row', alignItems: 'center' }}>
          <Img k="tiger_face" width={64} radius={32} style={{ marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 21, fontWeight: '800', color: C.text }}>{displayName}</Text>
            <Text style={{ fontSize: 13, color: C.skyDark, fontWeight: '700', marginTop: 2 }}>
              {TRACK_META[s.track].name[nl]} · {levelOfChapter(s.track, s.currentChapter[s.track]).short[nl]}
              {isAdmin ? ` (${nl === 'id' ? `Bab ${s.currentChapter[s.track]}/150` : `Ch. ${s.currentChapter[s.track]}/150`})` : ''}
            </Text>
            {session?.user.email ? <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{session.user.email}</Text> : null}
          </View>
        </Card>

        {/* Stats Grid */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Card style={{ flex: 1, padding: 14, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.skyDark }}>{s.xp}</Text>
            <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>Total XP</Text>
          </Card>
          <Card style={{ flex: 1, padding: 14, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.skyDark }}>{completedChapters}</Text>
            <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{nl === 'id' ? 'Bab Selesai' : 'Chapters'}</Text>
          </Card>
          <Card style={{ flex: 1, padding: 14, alignItems: 'center' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.skyDark }}>{s.kdramaPassed.length}/{KDRAMA_SCENES.length}</Text>
            <Text style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>K-Drama</Text>
          </Card>
        </View>

        {/* Hybrid Dual Audio Engine Card */}
        <Card style={{ marginTop: 14, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="musical-notes" size={19} color={C.skyDark} />
            <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.text }}>{tr('audioHybrid', nl)}</Text>
            <View style={{ backgroundColor: googleTtsOn ? C.greenBg : C.skySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: googleTtsOn ? C.green : C.skyDark }}>
                {googleTtsOn ? 'Google Cloud TTS' : 'Device Fallback'}
              </Text>
            </View>
          </View>
          <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 6, lineHeight: 19 }}>{tr('audioHybridDesc', nl)}</Text>
        </Card>

        {/* Settings */}
        <Card style={{ marginTop: 14, padding: 6 }}>
          <Pressable
            onPress={() => setTrackOpen(true)}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}
          >
            <Ionicons name="map-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>{tr('switchTrack', nl)}</Text>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>

          <Pressable
            onPress={() => set({ nl: nl === 'id' ? 'en' : 'id' })}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}
          >
            <Ionicons name="language-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>
              {nl === 'id' ? 'Bahasa Aplikasi' : 'App Language'}
            </Text>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.skyDark }}>
              {nl === 'id' ? 'Bahasa Indonesia' : 'English'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => nav.push({ name: 'pricing' })}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}
          >
            <Ionicons name="sparkles-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>
              {nl === 'id' ? 'Paket & Langganan (Plans)' : 'Subscription & Plans'}
            </Text>
            <View style={{ backgroundColor: C.skySoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginRight: 6 }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: C.skyDark }}>
                {trialActive ? `Trial D-${trialDaysLeft}` : planLabel(plan)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>

          <Pressable
            onPress={() => nav.push({ name: 'parentReport' })}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}
          >
            <Ionicons name="bar-chart-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>
              {nl === 'id' ? 'Laporan Belajar Mingguan' : 'Weekly Parent Report'}
            </Text>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>

          <Pressable
            onPress={() => nav.push({ name: 'certificates' })}
            style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}
          >
            <Ionicons name="ribbon-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>
              {nl === 'id' ? 'Sertifikat Kelulusan' : 'Official Certificates'}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: C.sub, marginRight: 6 }}>{s.certificates.length}/3</Text>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
            <Ionicons name="volume-high-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.text }}>
              {nl === 'id' ? 'Efek Suara' : 'Sound Effects'}
            </Text>
            <Switch value={s.sound} onValueChange={(v) => set({ sound: v })} trackColor={{ true: C.sky, false: '#CBD5E1' }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
            <Ionicons name="cellular-outline" size={20} color={C.skyDark} style={{ marginRight: 12 }} />
            <View style={{ flex: 1, marginRight: 10 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>
                {nl === 'id' ? 'Mode Hemat Data' : 'Data Saver Mode'}
              </Text>
              <Text style={{ fontSize: 11.5, color: C.sub, marginTop: 1 }}>
                {nl === 'id' ? 'Utamakan cache · matikan preload audio otomatis' : 'Cache first · pause automatic audio preloading'}
              </Text>
            </View>
            <Switch value={s.dataSaver} onValueChange={(v) => set({ dataSaver: v })} trackColor={{ true: C.sky, false: '#CBD5E1' }} />
          </View>
        </Card>

        {/* Admin-only Plan Preview Simulator (identical to Momoring) */}
        {isAdmin ? (
          <Card style={{ marginTop: 14, padding: 14 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.text, marginBottom: 8 }}>
              🛡️ {nl === 'id' ? 'Admin · Simulasi Paket (Paywall Preview)' : 'Admin · Plan Preview Simulator'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {([null, 'free', 'pro', 'plus'] as (PlanType | null)[]).map((pOpt) => {
                const on = (sub.simPlan ?? null) === pOpt;
                return (
                  <Pressable
                    key={pOpt ?? 'admin'}
                    onPress={() => setSub({ simPlan: pOpt })}
                    style={{
                      flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center',
                      backgroundColor: on ? C.skyDark : C.skySoft,
                    }}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: on ? '#fff' : C.sub }}>
                      {pOpt === null ? 'Admin' : pOpt.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        ) : null}

        <View style={{ marginTop: 18, gap: 10 }}>
          <Pressable
            onPress={() => { reset(); nav.reset({ name: 'native' }); }}
            style={{ paddingVertical: 13, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff', alignItems: 'center' }}
          >
            <Text style={{ color: C.sub, fontWeight: '700' }}>{nl === 'id' ? 'Ulangi Pengaturan Awal' : 'Reset Onboarding'}</Text>
          </Pressable>
          {session ? (
            <Pressable
              onPress={() => signOut()}
              style={{ paddingVertical: 13, borderRadius: 14, backgroundColor: '#FFF1F2', alignItems: 'center' }}
            >
              <Text style={{ color: C.heart, fontWeight: '700' }}>{nl === 'id' ? 'Keluar Akun' : 'Sign Out'}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <TrackModal visible={trackOpen} onClose={() => setTrackOpen(false)} />
      <TabBar tab="profile" />
    </Screen>
  );
}
