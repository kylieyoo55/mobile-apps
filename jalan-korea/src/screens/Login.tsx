// Login screen (Momoring layout, Pastel Sky Blue gradient + bouncy 3D Korean Baby Tiger).
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CuteTiger } from '../components/CuteTiger';
import { useScreenSize } from '../components/DeviceFrame';
import { signInWithEmail, signInWithGoogle, signUpWithEmail, useAuth } from '../lib/auth';
import { C } from '../theme';
import { CTA, Card, Img, Screen } from '../ui';

function GoogleLogo({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

function SocialButton({ label, onPress, dark, disabled, icon }: { label: string; onPress: () => void; dark?: boolean; disabled?: boolean; icon: React.ReactNode }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 52, borderRadius: 14, marginBottom: 12,
        backgroundColor: dark ? '#0F172A' : '#fff', borderWidth: dark ? 0 : 1, borderColor: '#CBD5E1',
        opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
      })}
    >
      {icon}
      <Text style={{ marginLeft: 10, fontSize: 16, fontWeight: '600', color: dark ? '#fff' : '#334155' }}>{label}</Text>
    </Pressable>
  );
}

export function LoginScreen() {
  const { authError, clearAuthError } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [heroW, setHeroW] = useState(0);
  const { height } = useScreenSize();
  const ins = useSafeAreaInsets();
  const heroH = Math.round(Math.max(300, Math.min(height * 0.48, 520)));

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setMsg(null); clearAuthError();
    try { await fn(); } catch (e) { setMsg({ text: (e as Error).message }); } finally { setBusy(false); }
  };

  const submit = () => run(async () => {
    if (!email.includes('@') || password.length < 6) throw new Error('Enter a valid email and a password of at least 6 characters.');
    if (mode === 'in') await signInWithEmail(email.trim(), password);
    else await signUpWithEmail(email.trim(), password);
  });

  const input = {
    height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff',
    paddingHorizontal: 14, fontSize: 16, color: C.text, marginBottom: 10,
  } as const;

  return (
    <Screen top={false}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View onLayout={(e) => setHeroW(e.nativeEvent.layout.width)} style={{ height: heroH + ins.top, overflow: 'hidden' }}>
            <LinearGradient colors={['#DCEFFA', '#EFF7FD', C.bg]} locations={[0, 0.62, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: heroH - 8 }}>
              {heroW > 0 ? <CuteTiger k="tiger_wave" w={heroW} h={heroH - 8} /> : null}
            </View>
          </View>
          <View style={{ marginTop: -28, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: C.bg, paddingHorizontal: 22, paddingTop: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <Img k="tiger_face" width={42} radius={12} style={{ marginRight: 10 }} />
              <Text style={{ fontSize: 30, fontWeight: '800', color: C.text }}>Jalan Korea</Text>
            </View>
            <Text style={{ fontSize: 14.5, color: C.sub, textAlign: 'center', marginTop: 4, marginBottom: 20 }}>
              Masuk untuk menyimpan progresmu · Sign in to save your progress
            </Text>

            <SocialButton disabled={busy} label="Continue with Google" icon={<GoogleLogo />} onPress={() => run(signInWithGoogle)} />

            <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 14 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
              <Text style={{ marginHorizontal: 10, color: C.muted, fontSize: 13 }}>or with email</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
            </View>

            <Card style={{ padding: 16 }}>
              <TextInput style={input} placeholder="Email" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
              <TextInput style={input} placeholder="Password" placeholderTextColor={C.muted} secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={submit} />
              <CTA label={mode === 'in' ? 'Sign in' : 'Create account'} arrow={false} disabled={busy} onPress={submit} style={{ marginTop: 4 }} />
              <Pressable onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null); }} style={{ marginTop: 12, alignItems: 'center' }}>
                <Text style={{ color: C.skyDark, fontSize: 14, fontWeight: '600' }}>
                  {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
                </Text>
              </Pressable>
            </Card>

            {busy ? <ActivityIndicator color={C.skyDark} style={{ marginTop: 14 }} /> : null}
            {msg ? <Text style={{ marginTop: 14, textAlign: 'center', color: msg.ok ? C.green : C.heart, fontSize: 14 }}>{msg.text}</Text> : null}
            {!msg && authError ? <Text style={{ marginTop: 14, textAlign: 'center', color: C.heart, fontSize: 14 }}>{authError}</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
