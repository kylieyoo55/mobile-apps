import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DeviceFrame } from './src/components/DeviceFrame';
import { AuthProvider, useAuth } from './src/lib/auth';
import { Nav, NavCtx, Route } from './src/nav';
import { CertificatesScreen } from './src/screens/Certificates';
import { HangulScreen } from './src/screens/Hangul';
import { KDramaGroupScreen, KDramaSceneScreen, KDramaScreen } from './src/screens/KDrama';
import { CheckpointScreen, CompleteScreen, LessonScreen, ReviewQuizScreen } from './src/screens/Lesson';
import { MockExamScreen } from './src/screens/MockExam';
import { LoginScreen } from './src/screens/Login';
import { HomeScreen, ProfileScreen, ReviewScreen, TryoutScreen } from './src/screens/Main';
import { LevelScreen, LevelTestScreen, NativeScreen, TrackScreen } from './src/screens/Onboarding';
import { ParentReportScreen } from './src/screens/ParentReport';
import { PricingScreen } from './src/screens/Pricing';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';
import { ToastHost, stopAllSpeech } from './src/ui';

function Router() {
  const { s, ready } = useStore();
  const auth = useAuth();
  const [stack, setStack] = useState<Route[]>([]);

  useEffect(() => {
    if (auth.enabled && !auth.session) {
      if (stack.length) setStack([]);
      return;
    }
    if (!ready) return;
    if (!stack.length) {
      setStack([s.onboarded ? { name: 'tabs', tab: 'learn' } : { name: 'native' }]);
      return;
    }
    if (s.onboarded && stack.length === 1 && stack[0].name === 'native') {
      setStack([{ name: 'tabs', tab: 'learn' }]);
    }
  }, [ready, auth.enabled, auth.session, s.onboarded, stack]);

  const nav: Nav = useMemo(
    () => ({
      route: stack[stack.length - 1],
      push: (r) => setStack((st) => [...st, r]),
      back: () =>
        setStack((st) => {
          if (st.length > 1) return st.slice(0, -1);
          const top = st[0];
          return top && top.name !== 'tabs' && top.name !== 'native' ? [{ name: 'tabs', tab: 'learn' }] : st;
        }),
      reset: (r) => setStack([r]),
    }),
    [stack],
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        nav.back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack, nav]);

  const r = nav.route;
  useLayoutEffect(() => { stopAllSpeech(); }, [r]);

  if (auth.ready && auth.enabled && !auth.session) {
    return (
      <View style={{ flex: 1 }}>
        <LoginScreen />
        <ToastHost />
      </View>
    );
  }
  if (!ready || !auth.ready || !r) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.skyDark} />
      </View>
    );
  }

  let screen: React.ReactNode = null;
  switch (r.name) {
    case 'native': screen = <NativeScreen />; break;
    case 'track': screen = <TrackScreen />; break;
    case 'level': screen = <LevelScreen />; break;
    case 'levelTest': screen = <LevelTestScreen />; break;
    case 'hangul': screen = <HangulScreen />; break;
    case 'lesson': screen = <LessonScreen key={`${r.track}-${r.chapter}-${r.step}-${r.session ?? 'auto'}`} track={r.track} chapter={r.chapter} step={r.step} session={r.session} />; break;
    case 'checkpoint': screen = <CheckpointScreen key={r.checkpointId} checkpointId={r.checkpointId} />; break;
    case 'reviewQuiz': screen = <ReviewQuizScreen />; break;
    case 'mock': screen = <MockExamScreen key={`${r.exam}-${r.setNum}`} exam={r.exam} setNum={r.setNum} />; break;
    case 'complete':
      screen = (
        <CompleteScreen
          xp={r.xp}
          acc={r.acc}
          passed={r.passed}
          title={r.title}
          subtitle={r.subtitle}
          certTrack={r.certTrack}
          durationSec={r.durationSec}
          maxCombo={r.maxCombo}
          sessionInfo={r.sessionInfo}
          nextAction={r.nextAction}
        />
      );
      break;
    case 'kdramaGroup': screen = <KDramaGroupScreen key={r.group} group={r.group} />; break;
    case 'kdramaScene': screen = <KDramaSceneScreen key={r.id} id={r.id} />; break;
    case 'pricing': screen = <PricingScreen reason={r.reason} recommended={r.recommended} />; break;
    case 'parentReport': screen = <ParentReportScreen />; break;
    case 'certificates': screen = <CertificatesScreen />; break;
    case 'tabs':
      screen =
        r.tab === 'review' ? <ReviewScreen />
        : r.tab === 'kdrama' ? <KDramaScreen />
        : r.tab === 'tryout' ? <TryoutScreen />
        : r.tab === 'profile' ? <ProfileScreen />
        : <HomeScreen />;
      break;
  }

  return (
    <NavCtx.Provider value={nav}>
      <View style={{ flex: 1 }}>
        {screen}
        <ToastHost />
      </View>
    </NavCtx.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <DeviceFrame>
        <AuthProvider>
          <StoreProvider>
            <StatusBar style="dark" />
            <Router />
          </StoreProvider>
        </AuthProvider>
      </DeviceFrame>
    </SafeAreaProvider>
  );
}
