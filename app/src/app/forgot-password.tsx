import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../flow/localized-native';
import { router, useLocalSearchParams } from 'expo-router';
import { resetPassword } from 'aws-amplify/auth';
import { AccountStep } from '../components/AccountStep';
import { s } from '../components/AuthScreen';
import { authError } from '../auth/aws';

export default function ForgotPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(typeof params.email === 'string' ? params.email : '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setNotice('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      const username = email.trim().toLowerCase();
      await resetPassword({ username });
      router.push({ pathname: '/reset-password', params: { email: username } });
    } catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }
  return <AccountStep title="Reset your password" subtitle="Enter your account email and we’ll send you a code to reset your password." button="Send reset code" onSubmit={submit} busy={busy} notice={notice}>
    <View style={s.field}><Text style={s.label}>Email address</Text><TextInput accessibilityLabel="Email address" style={s.input} placeholder="you@example.com" placeholderTextColor="#6d5a68" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" /></View>
  </AccountStep>;
}
