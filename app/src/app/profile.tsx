import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { fetchUserAttributes, signOut } from 'aws-amplify/auth';
import { authError, profileRequest, type Profile } from '../auth/aws';
import { getCapabilities } from '../flow/api';

export default function ProfileSetup() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [coordinator, setCoordinator] = useState(false);
  useEffect(() => {
    Promise.all([profileRequest('GET'), fetchUserAttributes()])
      .then(([saved, attributes]) => { setProfile(saved); setName(saved.displayName || attributes.name || ''); })
      .catch(error => setNotice(authError(error)));
    getCapabilities().then(value => setCoordinator(value.coordinator)).catch(() => setCoordinator(false));
  }, []);
  async function save() {
    if (!profile || !name.trim()) { setNotice('Enter your name.'); return; }
    setBusy(true);
    try { const saved = await profileRequest('PUT', { displayName: name.trim(), city: 'Bhopal', expectedVersion: profile.version }); setProfile(saved); setNotice('Your Bhopal profile is saved.'); router.replace('/home'); }
    catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }
  async function leave() { await signOut(); router.replace('/'); }
  return <View style={styles.page}>
    <Text style={styles.title}>Your profile</Text>
    {profile ? <>
      <Text style={styles.label}>Full name</Text>
      <TextInput accessibilityLabel="Full name" style={styles.input} value={name} onChangeText={setName} maxLength={80} autoComplete="name" />
      <Text style={styles.label}>City</Text><Text style={styles.city}>Bhopal</Text>
      <Pressable accessibilityRole="button" style={styles.button} onPress={save} disabled={busy}><Text style={styles.buttonText}>{busy ? 'Saving…' : 'Save profile'}</Text></Pressable>
    </> : <ActivityIndicator color="#792655" />}
    {!!notice && <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text>}
    {!!profile?.displayName && <Pressable accessibilityRole="button" onPress={() => router.push('/home')}><Text style={styles.signout}>Go to Home</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={() => router.push('/reports')}><Text style={styles.signout}>My Requests</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push('/commitments')}><Text style={styles.signout}>My Commitments</Text></Pressable>
    {coordinator && <Pressable accessibilityRole="button" onPress={() => router.push('/review')}><Text style={styles.signout}>Coordinator review queue</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={leave}><Text style={styles.signout}>Sign out</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, paddingTop: 70, backgroundColor: '#fbf7fa' },
  title: { fontFamily: 'Fraunces_400Regular', color: '#352031', fontSize: 32, marginBottom: 30 },
  label: { fontFamily: 'Inter_600SemiBold', color: '#352031', marginBottom: 7 },
  input: { borderWidth: 1, borderColor: '#d3c0cd', borderRadius: 12, padding: 14, backgroundColor: '#fff', marginBottom: 20 },
  city: { fontFamily: 'Inter_400Regular', color: '#655261', marginBottom: 26 },
  button: { backgroundColor: '#792655', borderRadius: 14, padding: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontFamily: 'Inter_600SemiBold' },
  notice: { color: '#655261', marginTop: 16, fontFamily: 'Inter_400Regular' },
  signout: { color: '#792655', marginTop: 35, fontFamily: 'Inter_600SemiBold' },
});
