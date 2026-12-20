import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Pressable, Text, TextInput } from '../flow/localized-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import { fetchAuthSession, signIn, signUp } from 'aws-amplify/auth';
import { authError, profileRequest } from '../auth/aws';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../flow/language';

export function AuthScreen({ mode }: { mode: 'login' | 'signup' }) {
  const signup = mode === 'signup';
  const { height } = useWindowDimensions();
  const compact = height < 900;
  const insets = useSafeAreaInsets();
  const { language, setLanguage } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(!signup);

  useEffect(() => {
    if (signup) return;
    let active = true;
    async function resumeSession() {
      try {
        const session = await fetchAuthSession();
        if (!active || !session.tokens?.accessToken) return;
        try {
          const profile = await profileRequest('GET');
          if (active) router.replace(profile.version > 0 ? '/home' : '/profile');
        } catch {
          if (active) router.replace('/profile');
        }
      } catch {
        // No saved session: stay on the login screen.
      } finally {
        if (active) setBusy(false);
      }
    }
    resumeSession();
    return () => { active = false; };
  }, [signup]);

  async function submit() {
    if (busy) return;
    const next: Record<string, string> = {};
    if (signup && (!name.trim() || name.trim().length > 80)) next.name = 'Enter your name (up to 80 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Enter your password.';
    else if (signup && (password.length < 12 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password))) next.password = 'Use 12 or more characters with uppercase, lowercase, and a number.';
    setErrors(next);
    if (Object.keys(next).length) { setNotice(''); return; }
    setBusy(true);
    setNotice('');
    try {
      const username = email.trim().toLowerCase();
      if (signup) {
        const result = await signUp({ username, password, options: { userAttributes: { email: username, name: name.trim() } } });
        if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
          router.push({ pathname: '/verify-email', params: { email: username } });
        } else {
          router.replace('/');
        }
      } else {
        const result = await signIn({ username, password });
        if (result.isSignedIn) {
          try {
            const profile = await profileRequest('GET');
            router.replace(profile.version > 0 ? '/home' : '/profile');
          } catch {
            router.replace('/profile');
          }
        } else if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
          router.push({ pathname: '/verify-email', params: { email: username } });
        } else if (result.nextStep.signInStep === 'RESET_PASSWORD') {
          router.push({ pathname: '/forgot-password', params: { email: username } });
        } else {
          setNotice('This account needs another sign-in step. Please contact the team.');
        }
      }
    } catch (error) {
      if (!signup && error instanceof Error && error.name === 'UserNotConfirmedException') {
        router.push({ pathname: '/verify-email', params: { email: email.trim().toLowerCase() } });
      } else {
        setNotice(signup ? authError(error) : `Sign-in failed: ${authError(error)}`);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.scroll, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 19) }]}>
        <View style={s.canvas}>
          <Image source={require('../../assets/figma/backdrop.svg')} style={s.backdrop} contentFit="cover" accessible={false} />
          <View style={[s.header, compact && s.compactHeader]}>
            <Pressable accessibilityRole="button" accessibilityLabel={language === 'en' ? 'Switch to Hindi' : 'Switch to English'} hitSlop={8} style={s.language} onPress={() => setLanguage(language === 'en' ? 'hi' : 'en')}><Text style={s.link}>{language === 'en' ? 'en' : 'हि'}</Text></Pressable>
            <Image source={require('../../assets/figma/wordmark.png')} accessibilityLabel="Insaaniyat" style={[s.logo, compact && s.compactLogo]} contentFit="cover" />
            <View style={s.authQuoteBlock}><Text translate={false} style={s.authQuote}>{language === 'hi' ? '“मदद करने वाले हाथ, प्रार्थना करने वाले होंठों से कहीं बेहतर हैं।”' : '“Helping hands are better than praying lips.”'}</Text><Text translate={false} style={s.quoteAuthor}>{language === 'hi' ? '— मदर टेरेसा' : '— Mother Teresa'}</Text></View>
            <View style={[s.tags, compact && s.compactTags]}>
              <View style={[s.tag, { backgroundColor: '#f5e4ed' }]}><Text style={[s.tagText, { color: '#63304f' }]}>Blankets &amp; warm clothes</Text></View>
              <View style={[s.tag, { backgroundColor: '#fae8d9' }]}><Text style={[s.tagText, { color: '#663b2a' }]}>Food</Text></View>
              <View style={[s.tag, { backgroundColor: '#eee6f1' }]}><Text style={[s.tagText, { color: '#55385e' }]}>Animal care</Text></View>
            </View>
          </View>
          <View style={[s.card, compact && s.compactCard, { marginTop: compact ? 12 : signup ? 35 : 51 }]}>
            <View style={s.heading}>
              <Text accessibilityRole="header" style={[s.title, signup && { fontSize: 30 }]}>{signup ? 'Create your account' : 'Log in'}</Text>
              <Text style={s.subtitle}>{signup ? 'Ask for help or offer support in Bhopal.' : 'Browse requests and offer what you can.'}</Text>
            </View>
            <View style={s.fields}>
              {signup && <View style={s.field}><Text style={s.label}>Full name</Text><TextInput accessibilityLabel="Full name" style={[s.input, errors.name && s.invalid]} placeholder="Enter your full name" placeholderTextColor="#6d5a68" value={name} onChangeText={setName} autoComplete="name" maxLength={80} />{errors.name && <Text style={s.error}>{errors.name}</Text>}</View>}
              <View style={s.field}><Text style={s.label}>Email address</Text><TextInput accessibilityLabel="Email address" style={[s.input, errors.email && s.invalid]} placeholder="you@example.com" placeholderTextColor="#6d5a68" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" />{errors.email && <Text style={s.error}>{errors.email}</Text>}</View>
              <View style={s.field}>
                <Text style={s.label}>Password</Text>
                <View style={[s.passwordBox, errors.password && s.invalid]}>
                  <TextInput accessibilityLabel="Password" style={s.passwordInput} placeholder={signup ? 'Create a password' : 'Enter your password'} placeholderTextColor="#6d5a68" value={password} onChangeText={setPassword} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete={signup ? 'new-password' : 'current-password'} onSubmitEditing={submit} returnKeyType="go" />
                  <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} hitSlop={6} style={s.reveal} onPress={() => setVisible(!visible)}><Text style={s.revealText}>{visible ? 'Hide' : 'Show'}</Text></Pressable>
                </View>
                {errors.password && <Text style={s.error}>{errors.password}</Text>}
              </View>
              {!signup && <Pressable accessibilityRole="button" hitSlop={10} style={s.forgot} onPress={() => router.push({ pathname: '/forgot-password', params: { email } })}><Text style={s.link}>Forgot password?</Text></Pressable>}
            </View>
            {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
            <View style={s.actions}>
              <Pressable accessibilityRole="button" onPress={submit} disabled={busy} style={({ pressed }) => [s.button, pressed && { opacity: 0.85 }]}><LinearGradient colors={['#862c63', '#66204d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.gradient}><Text style={s.buttonText}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</Text></LinearGradient></Pressable>
              <View style={s.divider} />
              <View style={s.account}><Text style={s.subtitle}>{signup ? 'Already have an account?' : 'Don’t have an account?'}</Text><Link href={signup ? '/' : '/signup'} replace accessibilityRole="link" style={s.accountLink}>{signup ? 'Log in' : 'Sign up'}</Link></View>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fbf7fa' },
  scroll: { flexGrow: 1, alignItems: 'center' },
  canvas: { width: '100%', maxWidth: 440 },
  backdrop: { position: 'absolute', top: 0, left: 0, width: '100%', height: 375 },
  header: { alignItems: 'center', paddingTop: 41 },
  compactHeader: { paddingTop: 18 },
  language: { position: 'absolute', right: 24, top: 20, width: 44, height: 38, borderWidth: 1, borderColor: '#c79bb8', borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff9fcd1' },
  logo: { width: 267, height: 178 },
  compactLogo: { width: 200, height: 133 },
  authQuoteBlock: { width: '100%', paddingHorizontal: 28, alignItems: 'center', gap: 4, marginTop: 4 },
  authQuote: { fontFamily: 'Fraunces_400Regular_Italic', fontSize: 16, lineHeight: 23, color: '#69294f', textAlign: 'center', flexShrink: 1 },
  quoteAuthor: { fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 16, color: '#792655', textAlign: 'center' },
  quoteRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  ornament: { height: 1, width: 17, backgroundColor: '#b66b96ab' },
  quote: { fontFamily: 'Fraunces_400Regular_Italic', fontSize: 22, lineHeight: 30, color: '#69294f' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 11, paddingHorizontal: 20 },
  compactTags: { marginTop: 6 },
  tag: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 99 },
  tagText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 17 },
  card: { marginHorizontal: 24, borderWidth: 1, borderColor: '#efe2eb', borderRadius: 28, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 24, backgroundColor: '#fff', boxShadow: '0px 2px 6px #5220440d, 0px 5px 18px #5220441c' },
  compactCard: { paddingTop: 18, paddingBottom: 18 },
  heading: { gap: 6, marginBottom: 24 },
  title: { fontFamily: 'Fraunces_400Regular', fontSize: 34, lineHeight: 40, letterSpacing: -0.7, color: '#352031' },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, color: '#655261' },
  fields: { gap: 15 },
  field: { gap: 6 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 19, color: '#352031' },
  input: { minHeight: 50, borderWidth: 1, borderColor: '#d3c0cd', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Inter_400Regular', fontSize: 14, color: '#352031', backgroundColor: '#fcf9fb' },
  passwordBox: { flexDirection: 'row', alignItems: 'center', minHeight: 50, borderWidth: 1, borderColor: '#d3c0cd', borderRadius: 12, backgroundColor: '#fcf9fb' },
  passwordInput: { flex: 1, minWidth: 0, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'Inter_400Regular', fontSize: 14, color: '#352031' },
  reveal: { paddingHorizontal: 12, justifyContent: 'center', minHeight: 48 },
  revealText: { fontFamily: 'Inter_600SemiBold', color: '#792655', fontSize: 12 },
  forgot: { alignSelf: 'flex-end' },
  link: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20, color: '#792655' },
  actions: { gap: 17, marginTop: 22 },
  button: { borderRadius: 14, boxShadow: '0px 4px 10px #52204426' },
  gradient: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 22 },
  divider: { height: 1, backgroundColor: '#eee3eb' },
  account: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5 },
  accountLink: { fontFamily: 'Inter_700Bold', fontSize: 14, lineHeight: 21, color: '#792655' },
  invalid: { borderColor: '#a32742' },
  error: { color: '#a32742', fontSize: 12, lineHeight: 18, fontFamily: 'Inter_400Regular' },
  notice: { marginTop: 16, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, color: '#655261' },
});
