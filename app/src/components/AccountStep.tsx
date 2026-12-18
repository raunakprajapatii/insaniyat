import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { s } from './AuthScreen';

export function AccountStep({ title, subtitle, children, button, onSubmit, busy, notice, footer, top = 344 }: {
  title: string; subtitle: ReactNode; children: ReactNode; button: string; onSubmit: () => void;
  busy: boolean; notice: string; footer?: ReactNode; top?: number;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [languageNotice, setLanguageNotice] = useState('');
  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.scroll, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 19) }]}>
      <View style={s.canvas}>
        <Image source={require('../../assets/figma/backdrop.svg')} style={s.backdrop} contentFit="cover" accessible={false} />
        <View style={s.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Language: English" style={s.language} onPress={() => setLanguageNotice('English is the current app language.')}><Text style={s.link}>en</Text></Pressable>
          <Image source={require('../../assets/figma/wordmark.png')} accessibilityLabel="Insaaniyat" style={s.logo} contentFit="cover" />
          <View style={s.quoteRow}><View style={s.ornament} /><Text style={[s.quote, width < 360 && { fontSize: 18 }]}>“Give warmth. Share care.”</Text><View style={s.ornament} /></View>
          <View style={s.tags}>
            <View style={[s.tag, { backgroundColor: '#f5e4ed' }]}><Text style={[s.tagText, { color: '#63304f' }]}>Blankets &amp; warm clothes</Text></View>
            <View style={[s.tag, { backgroundColor: '#fae8d9' }]}><Text style={[s.tagText, { color: '#663b2a' }]}>Food</Text></View>
            <View style={[s.tag, { backgroundColor: '#eee6f1' }]}><Text style={[s.tagText, { color: '#55385e' }]}>Animal care</Text></View>
          </View>
        </View>
        <View style={[s.card, { marginTop: top - 293 }]}>
          <View style={s.heading}><Text accessibilityRole="header" style={[s.title, { fontSize: 32 }]}>{title}</Text><Text style={s.subtitle}>{subtitle}</Text></View>
          <View style={s.fields}>{children}</View>
          {!!(notice || languageNotice) && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice || languageNotice}</Text>}
          <View style={s.actions}>
            <Pressable accessibilityRole="button" onPress={onSubmit} disabled={busy} style={s.button}><LinearGradient colors={['#862c63', '#66204d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.gradient}><Text style={s.buttonText}>{busy ? 'Please wait…' : button}</Text></LinearGradient></Pressable>
            <View style={s.divider} />
            {footer ?? <View style={s.account}><Link href="/" replace style={s.accountLink}>Back to log in</Link></View>}
          </View>
        </View>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
