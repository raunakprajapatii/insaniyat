import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable, Text, TextInput } from '../flow/localized-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchUserAttributes, signOut } from 'aws-amplify/auth';
import { authError, profilePhotoRequest, profileRequest, type Profile } from '../auth/aws';
import { getCapabilities } from '../flow/api';
import { chooseCasePhoto } from '../flow/photo';
import { Button, Card, colors } from '../flow/ui';
import { useLanguage } from '../flow/language';

export default function ProfileSetup() {
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [coordinator, setCoordinator] = useState(false);
  useEffect(() => {
    Promise.all([profileRequest('GET'), fetchUserAttributes()])
      .then(([saved, attributes]) => {
        setProfile(saved); setName(saved.displayName || attributes.name || '');
        if (saved.hasPhoto) profilePhotoRequest('GET').then(url => setPhotoUrl(url as string)).catch(() => setNotice('Could not load your profile photo.'));
      }).catch(error => setNotice(authError(error)));
    getCapabilities().then(value => setCoordinator(value.coordinator)).catch(() => setCoordinator(false));
  }, []);
  async function save() {
    if (!profile || !name.trim()) { setNotice('Enter your name.'); return; }
    setBusy(true); setNotice('');
    try { const saved = await profileRequest('PUT', { displayName: name.trim(), city: 'Bhopal', expectedVersion: profile.version }); setProfile(saved); setNotice('Your profile is saved.'); }
    catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }
  async function selectPhoto() {
    if (!profile?.displayName || busy) { setNotice('Save your name before adding a photo.'); return; }
    setBusy(true); setNotice('');
    try {
      const picked = await chooseCasePhoto('library');
      if (picked) {
        const saved = await profilePhotoRequest('POST', { data: picked.data, expectedVersion: profile.version }) as Profile;
        setProfile(saved); setPhotoUrl(picked.uri); setNotice('Your profile photo is saved.');
      }
    } catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }
  async function leave() { await signOut(); router.replace('/'); }
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, gap: 12 }}>
    <View style={s.titleRow}><Text accessibilityRole="header" style={s.title}>Your profile</Text><Pressable accessibilityRole="button" accessibilityLabel={language === 'en' ? 'Switch to Hindi' : 'Switch to English'} onPress={() => setLanguage(language === 'en' ? 'hi' : 'en')} style={s.languageButton}><Text style={s.languageText}>{language === 'en' ? 'en' : 'हि'}</Text></Pressable></View>
    <Card style={s.identity}><Pressable accessibilityRole="button" accessibilityLabel="Choose profile photo" onPress={selectPhoto} style={s.avatar}>{photoUrl ? <Image source={{ uri: photoUrl }} style={s.avatarImage} contentFit="cover" /> : <Text style={s.avatarText}>{name.trim() ? name.trim().slice(0, 1).toUpperCase() : '👤'}</Text>}</Pressable><View style={s.identityText}><Text translate={!profile?.displayName} style={s.identityName}>{profile?.displayName || 'Complete your profile'}</Text><Text style={s.muted}>Tap the picture to upload a photo</Text></View></Card>
    {profile ? <Card><Text style={s.label}>Full name</Text><TextInput accessibilityLabel="Full name" style={s.input} value={name} onChangeText={setName} maxLength={80} autoComplete="name" /><Text style={s.label}>City</Text><Text style={s.city}>⌖  Bhopal</Text><Button label={busy ? 'Saving…' : 'Save profile'} onPress={save} disabled={busy} /></Card> : <ActivityIndicator color={colors.plum} />}
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
    <Card><Text style={s.groupTitle}>Your activity</Text><Nav label="My Requests" onPress={() => router.push('/reports')} /><Nav label="My Commitments" onPress={() => router.push('/commitments')} />{coordinator && <Nav label="Coordinator review queue" onPress={() => router.push('/review')} />}</Card>
    {!!profile?.displayName && <Button label="Go to Home" secondary onPress={() => router.push('/home')} />}
    <Pressable accessibilityRole="button" onPress={leave} style={s.signout}><Text style={s.signoutText}>Sign out</Text></Pressable>
  </ScrollView></KeyboardAvoidingView>;
}

function Nav({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={s.nav}><Text style={s.navText}>{label}</Text><Text style={s.arrow}>›</Text></Pressable>; }

const s = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, languageButton: { minWidth: 44, minHeight: 40, borderRadius: 11, borderWidth: 1, borderColor: '#c79bb8', backgroundColor: '#fff9fc', alignItems: 'center', justifyContent: 'center' }, languageText: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  page: { flex: 1, backgroundColor: colors.canvas }, title: { fontFamily: 'Fraunces_400Regular', color: colors.ink, fontSize: 30 }, identity: { flexDirection: 'row', alignItems: 'center', gap: 14 }, avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, avatarImage: { width: 72, height: 72 }, avatarText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 30 }, identityText: { flex: 1, gap: 4 }, identityName: { fontFamily: 'Inter_700Bold', color: colors.ink, fontSize: 17 }, muted: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12 }, label: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 13, marginBottom: 6 }, input: { borderWidth: 1, borderColor: '#d3c0cd', borderRadius: 12, padding: 12, backgroundColor: '#fff', marginBottom: 14, color: colors.ink }, city: { color: colors.muted, fontFamily: 'Inter_600SemiBold', marginBottom: 18 }, notice: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 13 }, groupTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 21, marginBottom: 5 }, nav: { minHeight: 48, borderBottomWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, navText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 14 }, arrow: { color: colors.plum, fontSize: 25 }, signout: { alignItems: 'center', padding: 12 }, signoutText: { color: colors.plum, fontFamily: 'Inter_600SemiBold' },
});
