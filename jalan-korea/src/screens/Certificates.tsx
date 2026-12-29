// Official Jalan Korea Completion Certificates screen with A4 PDF Print, Download, and Email delivery.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { downloadCertificate, printCertificate, sendCertificateEmail } from '../lib/certificates';
import { useNav } from '../nav';
import { useDisplayName, useStore } from '../store';
import { C } from '../theme';
import { TRACK_META, type Certificate, type Track } from '../types';
import { Card, Mascot, RoundIcon, Screen, showToast } from '../ui';

const TRACKS: Track[] = ['general', 'topik', 'eps'];

export function CertificatesScreen() {
  const { s } = useStore();
  const { session, isAdmin } = useAuth();
  const name = useDisplayName();
  const nav = useNav();
  const nl = s.nl;
  const id = nl === 'id';

  const [email, setEmail] = useState(session?.user.email ?? '');
  const [sendingTrack, setSendingTrack] = useState<Track | null>(null);

  const onEmail = async (cert: Certificate) => {
    const to = email.trim();
    if (!to.includes('@')) {
      showToast(id ? 'Masukkan alamat email yang valid.' : 'Please enter a valid email address.');
      return;
    }
    setSendingTrack(cert.track);
    try {
      const res = await sendCertificateEmail(cert, to, nl, name);
      showToast(
        res.via === 'api'
          ? (id ? `Sertifikat dikirim ke ${to}!` : `Certificate emailed to ${to}!`)
          : (id ? 'Membuka aplikasi email untuk mengirim sertifikat.' : 'Opened email app with certificate details.'),
      );
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSendingTrack(null);
    }
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8 }}>
        <RoundIcon name="chevron-back" size={36} onPress={nav.back} />
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginLeft: 12 }}>
          {id ? 'Sertifikat Kelulusan' : 'Completion Certificates'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32 }}>
        <Card style={{ padding: 14, marginBottom: 14 }}>
          <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark, marginBottom: 6 }}>
            {id ? 'EMAIL PENERIMA SERTIFIKAT' : 'RECIPIENT EMAIL FOR CERTIFICATES'}
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={C.muted}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{
              height: 44, borderRadius: 12, borderWidth: 1, borderColor: C.line,
              backgroundColor: '#F8FAFC', paddingHorizontal: 12, fontSize: 14.5, color: C.text,
            }}
          />
        </Card>

        {TRACKS.map((t) => {
          const earned = s.certificates.find((c) => c.track === t);
          const cert: Certificate | undefined =
            earned ??
            (isAdmin
              ? {
                  id: `JK-${t.toUpperCase()}-PREVIEW`,
                  track: t,
                  learnerName: name,
                  issuedAt: new Date().toISOString(),
                  score: 100,
                }
              : undefined);
          const meta = TRACK_META[t];
          const busy = sendingTrack === t;

          return (
            <Card key={t} style={{ marginBottom: 14, overflow: 'hidden' }}>
              <LinearGradient
                colors={earned ? ['#7DD3FC', '#0284C7'] : cert ? ['#BAE6FD', '#38BDF8'] : ['#E2EFF8', '#CBD5E1']}
                style={{ padding: 18, flexDirection: 'row', alignItems: 'center' }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: cert ? '#E0F2FE' : C.sub, letterSpacing: 0.6 }}>
                    {earned ? 'JALAN KOREA OFFICIAL CERTIFICATE' : cert ? 'ADMIN PREVIEW CERTIFICATE' : 'JALAN KOREA OFFICIAL CERTIFICATE'}
                  </Text>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: cert ? '#fff' : C.text, marginTop: 4 }}>
                    {meta.name[nl]}
                  </Text>
                  <Text style={{ fontSize: 13, color: cert ? '#F0F9FF' : C.sub, marginTop: 2 }}>
                    {cert
                      ? `${cert.learnerName || name} · ${cert.score}% · ${cert.issuedAt.slice(0, 10)}`
                      : id
                        ? 'Lulus Ujian Akhir Total untuk membuka sertifikat'
                        : 'Pass the Final Comprehensive Exam to unlock'}
                  </Text>
                </View>
                {cert ? (
                  <Mascot k="tiger_wave" width={64} bob={false} />
                ) : (
                  <Ionicons name="ribbon-outline" size={36} color={C.sub} />
                )}
              </LinearGradient>

              {cert ? (
                <View style={{ flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#fff' }}>
                  <Pressable
                    onPress={() => void printCertificate(cert, name)}
                    style={{
                      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      backgroundColor: C.skySoft, borderRadius: 12, paddingVertical: 10, gap: 6,
                    }}
                  >
                    <Ionicons name="print-outline" size={16} color={C.skyDark} />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
                      {id ? 'Cetak / PDF' : 'Print / PDF'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => void downloadCertificate(cert, name)}
                    style={{
                      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      backgroundColor: C.skySoft, borderRadius: 12, paddingVertical: 10, gap: 6,
                    }}
                  >
                    <Ionicons name="download-outline" size={16} color={C.skyDark} />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: C.skyDark }}>
                      {id ? 'Unduh' : 'Download'}
                    </Text>
                  </Pressable>
                  <Pressable
                    disabled={busy}
                    onPress={() => void onEmail(cert)}
                    style={{
                      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      backgroundColor: C.skyDark, borderRadius: 12, paddingVertical: 10, gap: 6, opacity: busy ? 0.6 : 1,
                    }}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="mail-outline" size={16} color="#fff" />
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#fff' }}>Email</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
