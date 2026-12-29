// Modal to switch between the 3 tracks (General Korean, TOPIK, EPS-TOPIK) or jump by Level.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { TRACK_LEVELS, levelOfChapter } from '../data/courses';
import { canAccessChapter, canAccessTrack } from '../lib/accessControl';
import { useNav } from '../nav';
import { useStore, useSubscription } from '../store';
import { C, shadow } from '../theme';
import { TRACK_META, type Track } from '../types';

const TRACKS: Track[] = ['general', 'topik', 'eps'];

export function TrackModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { s, set, setTrackChapter } = useStore();
  const { sub, isAdmin, plan } = useSubscription();
  const nav = useNav();
  const nl = s.nl;
  const active = s.track;
  const curLevel = levelOfChapter(active, s.currentChapter[active]);
  const levels = TRACK_LEVELS[active];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.42)', justifyContent: 'center', padding: 20 }}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: '#fff', borderRadius: 24, padding: 20, maxHeight: '85%', ...shadow }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: C.text }}>
              {nl === 'id' ? 'Jalur Kursus & Level' : 'Course Track & Level'}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close-circle" size={26} color={C.muted} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark, marginBottom: 8 }}>
              {isAdmin
                ? (nl === 'id' ? '3 JALUR LENGKAP (ADMIN · 150 BAB)' : '3 FULL TRACKS (ADMIN · 150 CH EACH)')
                : (nl === 'id' ? 'PILIH JALUR BELAJAR' : 'CHOOSE YOUR TRACK')}
            </Text>
            {TRACKS.map((t) => {
              const meta = TRACK_META[t];
              const on = t === active;
              const trackOk = canAccessTrack(sub, t, isAdmin);
              return (
                <Pressable
                  key={t}
                  onPress={() => {
                    onClose();
                    if (!trackOk) {
                      nav.push({ name: 'pricing', reason: 'track', recommended: 'plus' });
                      return;
                    }
                    set({ track: t });
                  }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginBottom: 8,
                    backgroundColor: on ? C.skySoft : '#F8FAFC',
                    borderWidth: 2, borderColor: on ? C.sky : C.lineSoft,
                    opacity: trackOk ? 1 : 0.75,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>{meta.name[nl]}</Text>
                      {isAdmin ? (
                        <View style={{ backgroundColor: on ? C.skyDark : C.skySoft, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#fff' : C.skyDark }}>{meta.badge}</Text>
                        </View>
                      ) : !trackOk ? (
                        <View style={{ backgroundColor: '#FEF3C7', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                          <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#B45309' }}>PLUS</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 12.5, color: C.sub, marginTop: 3 }}>{meta.desc[nl]}</Text>
                  </View>
                  <Ionicons
                    name={on ? 'checkmark-circle' : trackOk ? 'chevron-forward' : 'lock-closed'}
                    size={trackOk ? 22 : 18}
                    color={on ? C.skyDark : C.muted}
                  />
                </Pressable>
              );
            })}

            <Text style={{ fontSize: 12.5, fontWeight: '700', color: C.skyDark, marginTop: 12, marginBottom: 8 }}>
              {nl === 'id' ? 'PILIH LEVEL (JALUR AKTIF)' : 'JUMP TO LEVEL (ACTIVE TRACK)'}
            </Text>
            <View style={{ gap: 7 }}>
              {levels.map((lv) => {
                const on = lv.idx === curLevel.idx;
                const lvOk = canAccessChapter(sub, lv.from, active, isAdmin);
                return (
                  <Pressable
                    key={lv.idx}
                    onPress={() => {
                      onClose();
                      if (!lvOk) {
                        nav.push({ name: 'pricing', reason: 'node', recommended: plan === 'free' ? 'pro' : 'plus' });
                        return;
                      }
                      setTrackChapter(active, lv.from);
                    }}
                    style={{
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                      paddingHorizontal: 13, paddingVertical: 10, borderRadius: 13,
                      backgroundColor: on ? C.skyDark : C.skySoft,
                      opacity: lvOk ? 1 : 0.72,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: on ? '#fff' : C.text }}>
                        {lv.label[nl]}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: on ? '#E0F2FE' : C.sub, marginTop: 1 }}>
                        {lv.desc[nl]}{isAdmin ? ` · Ch. ${lv.from}–${lv.to}` : ''}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 8 }}>
                      {!lvOk ? <Ionicons name="lock-closed" size={14} color={on ? '#E0F2FE' : C.muted} /> : null}
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: on ? '#fff' : C.skyDark }}>
                        {lv.cefr}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
