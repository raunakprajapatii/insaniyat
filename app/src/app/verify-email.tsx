import { useState } from 'react';
import { View } from 'react-native';
import { Pressable, Text, TextInput } from '../flow/localized-native';
import { router, useLocalSearchParams } from 'expo-router';
import { confirmSignUp, resendSignUpCode } from 'aws-amplify/auth';
import { AccountStep } from '../components/AccountStep';
import { s } from '../components/AuthScreen';
import { authError } from '../auth/aws';

export default function VerifyEmail() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function verify() {
    if (!email) { setNotice('Return to sign up and enter your email.'); return; }
    if (!/^\d{6}$/.test(code)) { setNotice('Enter the six-digit code from your email.'); return; }
    setBusy(true);
    try {
      await confirmSignUp({ username: email, confirmationCode: code });
      router.replace('/');
    } catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }

  async function resend() {
    if (!email) { setNotice('Return to sign up and enter your email.'); return; }
    setBusy(true);
    try { await resendSignUpCode({ username: email }); setNotice('A new code was sent to your email.'); }
    catch (error) { setNotice(authError(error)); }
    finally { setBusy(false); }
  }

  return <AccountStep title="Verify your email" subtitle={<>Enter the 6-digit code we sent to{`\n`}<Text style={{ fontFamily: 'Inter_700Bold' }}>{email || 'your email'}</Text></>}
    button="Verify email" onSubmit={verify} busy={busy} notice={notice}
    footer={<View style={s.account}><Text style={s.subtitle}>Didn’t get a code?</Text><Pressable accessibilityRole="button" onPress={resend} disabled={busy}><Text style={s.accountLink}>Resend code</Text></Pressable></View>}>
    <View style={s.field}>
      <Text style={s.label}>Verification code</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: 6 }, (_, index) => <View key={index} style={[s.input, { flex: 1, paddingHorizontal: 0, alignItems: 'center', justifyContent: 'center', borderColor: index === code.length ? '#792655' : '#d3c0cd' }]}><Text style={{ fontFamily: 'Inter_400Regular', color: '#6d5a68', fontSize: 16 }}>{code[index] || '–'}</Text></View>)}
      </View>
      <TextInput accessibilityLabel="Six-digit verification code" value={code} onChangeText={value => setCode(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} style={{ position: 'absolute', top: 24, width: '100%', height: 50, opacity: 0.01 }} />
    </View>
  </AccountStep>;
}
