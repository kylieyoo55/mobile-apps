// Bouncy 3D Korean Baby Tiger login & welcome hero (Momoring CutePanda motion, sky-blue sparkles).
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import { IMG, ImgKey } from '../images';

const ND = Platform.OS !== 'web';

export type Bit = { icon: keyof typeof Ionicons.glyphMap; color: string; x: number; size: number; delay: number; dur: number };
const BITS: Bit[] = [
  { icon: 'sparkles', color: '#38BDF8', x: 0.08, size: 24, delay: 0, dur: 2800 },
  { icon: 'heart', color: '#7DD3FC', x: 0.86, size: 24, delay: 500, dur: 2600 },
  { icon: 'star', color: '#FBBF24', x: 0.78, size: 20, delay: 1300, dur: 3000 },
  { icon: 'sparkles', color: '#0EA5E9', x: 0.16, size: 18, delay: 1800, dur: 2700 },
  { icon: 'heart', color: '#93C5FD', x: 0.92, size: 16, delay: 2400, dur: 2900 },
  { icon: 'star', color: '#FDE047', x: 0.05, size: 18, delay: 3000, dur: 2600 },
];

export function Floaty({ bit, w, h }: { bit: Bit; w: number; h: number }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(bit.delay),
        Animated.timing(t, { toValue: 1, duration: bit.dur, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bit, t]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -h * 0.55] });
  const translateX = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 8, 0, -8, 0] });
  const opacity = t.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] });
  const scale = t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.1, 0.8] });
  return (
    <Animated.View style={{ position: 'absolute', left: bit.x * w - bit.size / 2, top: h * 0.62, opacity, transform: [{ translateY }, { translateX }, { scale }] }}>
      <Ionicons name={bit.icon} size={bit.size} color={bit.color} />
    </Animated.View>
  );
}

export function CuteTiger({ k = 'tiger_wave', w, h }: { k?: ImgKey; w: number; h: number }) {
  const [enter] = useState(() => new Animated.Value(0));
  const [hop] = useState(() => new Animated.Value(0));
  const [sway] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 4, tension: 60, useNativeDriver: ND }).start();
    const hopLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(hop, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.timing(hop, { toValue: -1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(hop, { toValue: 0, duration: 160, easing: Easing.out(Easing.back(3)), useNativeDriver: ND }),
        Animated.delay(700),
      ]),
    );
    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(sway, { toValue: -1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    hopLoop.start();
    swayLoop.start();
    return () => { hopLoop.stop(); swayLoop.stop(); };
  }, [enter, hop, sway]);

  const size = Math.min(w * 0.78, h * 0.92 * IMG[k].ar);
  const enterY = enter.interpolate({ inputRange: [0, 1], outputRange: [h * 0.45, 0] });
  const enterS = enter.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });
  const hopY = hop.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, -h * 0.05] });
  const scaleX = hop.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.06, 1, 0.97] });
  const scaleY = hop.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.93, 1, 1.04] });
  const rotate = sway.interpolate({ inputRange: [-1, 1], outputRange: ['-3.5deg', '3.5deg'] });

  return (
    <>
      {w > 0 ? BITS.map((b, i) => <Floaty key={i} bit={b} w={w} h={h} />) : null}
      <Animated.View
        style={{
          position: 'absolute', bottom: 8, left: (w - size) / 2, width: size, height: size / IMG[k].ar,
          transform: [{ translateY: enterY }, { scale: enterS }, { translateY: hopY }, { rotate }, { scaleX }, { scaleY }],
          transformOrigin: 'bottom',
        }}
      >
        <Animated.Image source={IMG[k].src} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
      </Animated.View>
    </>
  );
}
