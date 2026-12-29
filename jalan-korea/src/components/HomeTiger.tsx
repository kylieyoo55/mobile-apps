// Interactive BIG Home Header Convenience Store Tiger mascot (fills hero cleanly like Momoring's HomePanda).
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable } from 'react-native';
import { IMG } from '../images';
import { Bit, Floaty } from './CuteTiger';

const ND = Platform.OS !== 'web';
const BITS: Bit[] = [
  { icon: 'sparkles', color: '#FFFFFF', x: 0.04, size: 20, delay: 400, dur: 2900 },
  { icon: 'heart', color: '#FFF0F3', x: 0.96, size: 18, delay: 1400, dur: 2700 },
  { icon: 'star', color: '#FEF08A', x: 0.88, size: 15, delay: 2500, dur: 3100 },
];

const to = (v: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.sin)) =>
  Animated.timing(v, { toValue, duration, easing, useNativeDriver: ND });

export function HomeTiger({ space, heroH = 236 }: { space: number; heroH?: number }) {
  const h = Math.min(heroH + 14, space >= 560 ? 270 : 228);
  const width = Math.min(space * 0.54, h * IMG.tiger_wave.ar);
  const finalH = width / IMG.tiger_wave.ar;
  const [enter] = useState(() => new Animated.Value(0));
  const [breath] = useState(() => new Animated.Value(0));
  const [tilt] = useState(() => new Animated.Value(0));
  const [jump] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 5, tension: 65, useNativeDriver: ND }).start();
    const idle = [
      Animated.loop(Animated.sequence([to(breath, 1, 1500), to(breath, 0, 1500)])),
      Animated.loop(Animated.sequence([to(tilt, 1, 1750), to(tilt, -1, 1750)])),
    ];
    idle.forEach((a) => a.start());
    return () => { idle.forEach((a) => a.stop()); };
  }, [enter, breath, tilt]);

  const hello = () => {
    jump.setValue(0);
    Animated.sequence([
      to(jump, 1, 180, Easing.out(Easing.quad)),
      Animated.spring(jump, { toValue: 0, friction: 4, tension: 120, useNativeDriver: ND }),
    ]).start();
  };

  return (
    <Pressable onPress={hello} accessibilityRole="image" accessibilityLabel="Convenience store tiger waving hello" style={{ width, height: finalH }}>
      {BITS.map((b, i) => <Floaty key={i} bit={b} w={width} h={finalH} />)}
      <Animated.View
        style={{
          width, height: finalH, transformOrigin: 'bottom',
          transform: [
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [finalH * 0.45, 0] }) },
            { translateY: jump.interpolate({ inputRange: [0, 1], outputRange: [0, -finalH * 0.08] }) },
            { rotate: tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-2.2deg', '2.2deg'] }) },
            { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.022] }) },
          ],
        }}
      >
        <Image source={IMG.tiger_wave.src} resizeMode="contain" style={{ width, height: finalH }} />
      </Animated.View>
    </Pressable>
  );
}
