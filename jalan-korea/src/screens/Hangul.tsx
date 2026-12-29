// Hangul Starter Lab: interactive consonants, vowels, batchim & <=3-char words with Zone A ultra-precise audio.
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { HANGUL_GROUPS } from '../data/hangul';
import { tr } from '../i18n';
import { useNav } from '../nav';
import { playSfx } from '../sfx';
import { useStore } from '../store';
import { C } from '../theme';
import { CTA, Card, Mascot, RoundIcon, Screen, SpeakerBtn, Tap, sayKorean } from '../ui';

export function HangulScreen() {
  const { s, set, addXp } = useStore();
  const nav = useNav();
  const nl = s.nl;
  const [grpIdx, setGrpIdx] = useState(0);
  const [selected, setSelected] = useState(0);

  const grp = HANGUL_GROUPS[grpIdx];
  const item = grp.items[selected] ?? grp.items[0];
  const done = s.hangulDone.includes(grp.id);

  const markDone = () => {
    playSfx('complete', s.sound);
    if (!done) {
      set({ hangulDone: [...s.hangulDone, grp.id] });
      addXp(20);
    }
    if (grpIdx + 1 < HANGUL_GROUPS.length) {
      setGrpIdx(grpIdx + 1);
      setSelected(0);
    } else {
      nav.back();
    }
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8 }}>
        <RoundIcon name="chevron-back" size={36} onPress={nav.back} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{tr('hangulLab', nl)}</Text>
          <Text style={{ fontSize: 12.5, color: C.skyDark, fontWeight: '600' }}>
            {nl === 'id' ? 'Zone A · Audio Presisi Tinggi (≤3 huruf)' : 'Zone A · Ultra-Precise Audio (≤3 chars)'}
          </Text>
        </View>
        <Mascot k="tiger_listen" width={42} bob={false} />
      </View>

      {/* Group selector pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 48 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 8, alignItems: 'center' }}>
        {HANGUL_GROUPS.map((g, i) => {
          const on = i === grpIdx;
          const isDone = s.hangulDone.includes(g.id);
          return (
            <Pressable
              key={g.id}
              onPress={() => { setGrpIdx(i); setSelected(0); }}
              style={{
                flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18,
                backgroundColor: on ? C.skyDark : '#fff', borderWidth: 1.5, borderColor: on ? C.skyDark : C.line,
              }}
            >
              {isDone ? <Ionicons name="checkmark-circle" size={14} color={on ? '#fff' : C.green} style={{ marginRight: 5 }} /> : null}
              <Text style={{ fontSize: 13, fontWeight: '700', color: on ? '#fff' : C.text }}>{g.ko}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32 }}>
        <Card style={{ padding: 16, marginBottom: 14 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>{grp.ko}</Text>
          <Text style={{ fontSize: 18.5, fontWeight: '800', color: C.text, marginTop: 2 }}>{grp.title[nl]}</Text>
          <Text style={{ fontSize: 13.5, color: C.sub, marginTop: 6, lineHeight: 20 }}>{grp.tip[nl]}</Text>
        </Card>

        {/* Active large spotlight card with BIG peeking Convenience Store Tiger */}
        <View style={{ alignItems: 'center', marginBottom: -12, zIndex: 3 }}>
          <Mascot k="tiger_peek" width={230} />
        </View>
        <Card style={{ padding: 22, alignItems: 'center', marginBottom: 16 }}>
          {item.name ? (
            <View style={{ backgroundColor: C.skySoft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: C.skyDark }}>
                {nl === 'id' ? `Konsonan ${item.name}` : `Consonant ${item.name}`}
              </Text>
            </View>
          ) : null}
          <Text style={{ fontSize: 64, fontWeight: '800', color: C.text }}>{item.big}</Text>
          <Text style={{ fontSize: 20, fontWeight: '700', color: C.skyDark, marginTop: 4 }}>{item.rom}</Text>
          {item.m ? <Text style={{ fontSize: 15, color: C.sub, marginTop: 4 }}>{item.m[nl]}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 14, marginTop: 16 }}>
            <SpeakerBtn size={48} onPress={() => sayKorean(item.say, { zone: 'precise', rate: 0.84 })} />
            <SpeakerBtn size={48} slow onPress={() => sayKorean(item.say, { zone: 'precise', rate: 0.65 })} />
          </View>
        </Card>

        {/* Tappable Hangul grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {grp.items.map((it, idx) => {
            const on = idx === selected;
            return (
              <Tap
                key={it.big + idx}
                onPress={() => {
                  setSelected(idx);
                  sayKorean(it.say, { zone: 'precise', rate: 0.84 });
                }}
              >
                <View
                  style={{
                    width: 82, paddingVertical: 12, borderRadius: 16, alignItems: 'center',
                    backgroundColor: on ? C.skySoft : '#fff',
                    borderWidth: 2, borderColor: on ? C.skyDark : C.line,
                  }}
                >
                  <Text style={{ fontSize: 28, fontWeight: '800', color: C.text }}>{it.big}</Text>
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.skyDark, marginTop: 2 }}>{it.rom}</Text>
                </View>
              </Tap>
            );
          })}
        </View>

        <CTA
          label={grpIdx + 1 < HANGUL_GROUPS.length ? (nl === 'id' ? 'Selesai · Bagian Berikutnya' : 'Complete · Next Group') : (nl === 'id' ? 'Selesai Lab Hangul!' : 'Finish Hangul Lab!')}
          onPress={markDone}
          style={{ marginTop: 22 }}
        />
      </ScrollView>
    </Screen>
  );
}
