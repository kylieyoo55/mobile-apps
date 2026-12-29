// K-Drama cast portraits: uses Momoring's Chinese character portraits (as requested in PRD) with crisp sky rings.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, ImageSourcePropType, Platform, StyleSheet, View } from 'react-native';
import type { Look } from '../types';
import { shadow } from '../theme';

type Face = { bg: string; picture: ImageSourcePropType };
const FACES: Record<Look, Face> = {
  longHair: { bg: '#BAE6FD', picture: require('../../assets/img/people/longHair.webp') },
  bob: { bg: '#C7E8FA', picture: require('../../assets/img/people/bob.webp') },
  ponytail: { bg: '#E0F2FE', picture: require('../../assets/img/people/ponytail.webp') },
  mom: { bg: '#E0E7FF', picture: require('../../assets/img/people/mom.webp') },
  shortHair: { bg: '#DBEAFE', picture: require('../../assets/img/people/shortHair.webp') },
  glasses: { bg: '#E0F2FE', picture: require('../../assets/img/people/glasses.webp') },
  boss: { bg: '#CBD5E1', picture: require('../../assets/img/people/boss.webp') },
  dad: { bg: '#E2E8F0', picture: require('../../assets/img/people/dad.webp') },
};

const ND = Platform.OS !== 'web';

export function Person({ look, size, ring = '#fff', animate = true }: { look: Look; size: number; ring?: string; animate?: boolean }) {
  const d = FACES[look];
  const [pop] = useState(() => new Animated.Value(animate ? 0.8 : 1));
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate) return;
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 140, useNativeDriver: ND }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1650, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(bob, { toValue: 0, duration: 1650, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, pop, bob]);

  const full = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Animated.View
      accessibilityRole="image"
      style={{
        ...full,
        backgroundColor: d.bg,
        overflow: 'hidden',
        ...shadow,
        transform: [
          { scale: pop },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -2.5] }) },
        ],
      }}
    >
      <Image source={d.picture} resizeMode="cover" style={full} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: size / 2, borderWidth: 2.5, borderColor: ring }]} />
    </Animated.View>
  );
}
