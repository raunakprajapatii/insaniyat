import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../flow/localized-native';
import { router, useLocalSearchParams } from 'expo-router';
import { confirmResetPassword } from 'aws-amplify/auth';
import { AccountStep } from '../components/AccountStep';
import { s } from '../components/AuthScreen';
import { authError } from '../auth/aws';

export default function ResetPassword() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function submit() {
    if (!/^\d{6}$/.test(code)) { setNotice('Enter the six-digit code from your email.'); return; }
    if (password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) { setNotice('Use 12 or more characters with uppercase, lowercase, and a number.'); return; }
    setBusy(true);
    try { await confirmResetPassword({ username: email, confirmationCode: code, newPassword: password }); router.replace('/'); }
    catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }
  return <AccountStep title="Set a new password" subtitle={`Enter the code sent to ${email} and choose a new password.`} button="Reset password" onSubmit={submit} busy={busy} notice={notice}>
    <View style={s.field}><Text style={s.label}>Verification code</Text><TextInput accessibilityLabel="Verification code" style={s.input} value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} /></View>
    <View style={s.field}><Text style={s.label}>New password</Text><TextInput accessibilityLabel="New password" style={s.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" /></View>
  </AccountStep>;
}
