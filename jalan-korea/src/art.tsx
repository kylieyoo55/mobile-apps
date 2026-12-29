// Flags & soft milky pastel sky-blue mascot stage cards (Momoring exact design flow).
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { IMG, ImgKey } from './images';
import { C } from './theme';
import { Mascot } from './ui';

export function Flag({ k, h = 18 }: { k: ImgKey; h?: number }) {
  if (k === 'flag_kr') return <KoreaFlag h={h} />;
  return <Image source={IMG[k].src} style={{ height: h, width: h * IMG[k].ar, borderRadius: 3 }} />;
}

const BARS = ['M-6-25H6', 'M-6-22H6', 'M-6-19H6', 'M-6 19H6', 'M-6 22H6', 'M-6 25H6'].join('');
function KoreaFlag({ h }: { h: number }) {
  return (
    <View style={{ height: h, width: h * 1.5, borderRadius: 3, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: '#CBD5E1' }}>
      <Svg width="100%" height="100%" viewBox="-36 -24 72 48">
        <Rect x={-36} y={-24} width={72} height={48} fill="#fff" />
        <G transform="rotate(-56.3099325)">
          <Path d={BARS} stroke="#000" strokeWidth={2} />
          <Path d="M0 17v10" stroke="#fff" strokeWidth={1} />
          <Circle r={12} fill="#CD2E3A" />
          <Path d="M0-12A6 6 0 0 0 0 0A6 6 0 0 1 0 12A12 12 0 0 1 0-12Z" fill="#0047A0" />
        </G>
        <G transform="rotate(-123.6900675)">
          <Path d={BARS} stroke="#000" strokeWidth={2} />
          <Path d="M0-23.5v3M0 17v3.5M0 23.5v3" stroke="#fff" strokeWidth={1} />
        </G>
      </Svg>
    </View>
  );
}

export function Bubble({ text, style, big }: { text: string; style: object; big?: boolean }) {
  return (
    <View
      style={[
        {
          position: 'absolute', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6,
          shadowColor: C.shadow, shadowOpacity: 0.16, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3, zIndex: 5,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: big ? 17 : 14.5, fontWeight: '700', color: C.text }}>{text}</Text>
    </View>
  );
}

export function Stage({ height, pop, children }: { height: number; pop: number; children: React.ReactNode }) {
  return (
    <View style={{ height }}>
      <LinearGradient
        colors={['#F2F8FE', '#E3F1FC']}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: -pop, alignItems: 'center', justifyContent: 'flex-end' }}>
        {children}
      </View>
    </View>
  );
}

export function ExamArt({ height = 148, pop = 42 }: { height?: number; pop?: number }) {
  const w = (height + pop - 26) * IMG.tiger_study.ar;
  const capW = w * 0.44;
  const booksW = 62;
  return (
    <Stage height={height} pop={pop}>
      <View style={{ width: w, alignItems: 'center', marginBottom: 4 }}>
        <Mascot k="tiger_study" width={w} />
        <Image
          source={IMG.prop_cap.src}
          resizeMode="contain"
          style={{
            position: 'absolute',
            top: -w * 0.1,
            width: capW,
            height: capW / IMG.prop_cap.ar,
            transform: [{ rotate: '-8deg' }],
          }}
        />
      </View>
      <Image
        source={IMG.prop_books.src}
        resizeMode="contain"
        style={{
          position: 'absolute',
          left: 18,
          bottom: 10,
          width: booksW,
          height: booksW / IMG.prop_books.ar,
        }}
      />
      <Ionicons name="sparkles" size={22} color="#F0B94B" style={{ position: 'absolute', right: 26, top: pop + 8 }} />
    </Stage>
  );
}
