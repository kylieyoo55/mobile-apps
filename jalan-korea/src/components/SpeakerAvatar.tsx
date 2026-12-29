// Chapter dialogue avatars: Chinese Panda face (Momoring) + 3D Korean Baby Tiger face (Jalan Korea).
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, Platform, View } from 'react-native';
import { IMG } from '../images';
import { C, shadow } from '../theme';

const ND = Platform.OS !== 'web';

export function SpeakerAvatar({
  who,
  size = 48,
}: {
  who: 'panda' | 'tiger';
  size?: number;
}) {
  const isTiger = who === 'tiger';
  const [pop] = useState(() => new Animated.Value(0));
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 150, useNativeDriver: ND }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        Animated.timing(bob, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pop, bob]);

  return (
    <Animated.View
      style={{
        marginLeft: isTiger ? 8 : 0,
        marginRight: isTiger ? 0 : 8,
        transform: [
          { scale: pop },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
          { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['-3.5deg', '3.5deg'] }) },
        ],
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          backgroundColor: isTiger ? '#E0F2FE' : '#F1F5F9',
          borderWidth: 2.5,
          borderColor: isTiger ? C.sky : '#FFFFFF',
          ...shadow,
        }}
      >
        {isTiger ? (
          <Image source={IMG.tiger_face.src} style={{ width: size, height: size }} resizeMode="cover" />
        ) : (
          <Image
            source={IMG.panda_study.src}
            style={{ width: size * 1.18, height: size * 1.18, position: 'absolute', left: -size * 0.09, top: -size * 0.04 }}
            resizeMode="cover"
          />
        )}
      </View>
    </Animated.View>
  );
}
