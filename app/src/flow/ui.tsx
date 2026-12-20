import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable, Text } from './localized-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Category } from './api';

export const colors = { ink: '#352031', muted: '#655261', plum: '#792655', border: '#eadde6', canvas: '#fbf7fa', blush: '#f7e7f0' };
export const mapImage = require('../../assets/figma/flow/bhopal-map.jpg');

export function Page({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const content = <View style={[styles.pageContent, { paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 18) + 12 }]}>{children}</View>;
  return scroll ? <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><ScrollView style={styles.page} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">{content}</ScrollView></KeyboardAvoidingView> : <View style={styles.page}>{content}</View>;
}

export function Hero({ eyebrow, title, subtitle, compact = false }: { eyebrow?: string; title: string; subtitle?: string; compact?: boolean }) {
  return <View style={[styles.hero, compact && { paddingBottom: 12 }]}>
    <Image source={mapImage} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
    <View style={styles.heroTint} />
    <View style={styles.heroNav}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>←</Text></Pressable>
      <View style={styles.city}><Text style={styles.cityText}>♧  Bhopal</Text></View>
    </View>
    {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>}
    <Text accessibilityRole="header" style={[styles.heroTitle, compact && { fontSize: 18, lineHeight: 26 }]}>{title}</Text>
    {!!subtitle && <Text style={styles.heroSubtitle}>{subtitle}</Text>}
  </View>;
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ label, onPress, secondary = false, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && { opacity: 0.82 }, disabled && { opacity: 0.55 }]}>
    {secondary ? <Text style={styles.secondaryText}>{label}</Text> : <LinearGradient colors={['#862c63', '#66204d']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradient}><Text style={styles.buttonText}>{label}</Text></LinearGradient>}
  </Pressable>;
}

export function Badge({ category }: { category: Category }) {
  return <View style={[styles.badge, category === 'animals' && { backgroundColor: '#e5f0eb' }]}><Text style={[styles.badgeText, category === 'animals' && { color: '#356459' }]}>{category === 'people' ? '♡  People' : '♧  Animals'}</Text></View>;
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  scroll: { flexGrow: 1 },
  pageContent: { flexGrow: 1, paddingHorizontal: 16, gap: 12 },
  hero: { marginHorizontal: -16, marginTop: -10, paddingHorizontal: 22, paddingTop: 6, paddingBottom: 20, backgroundColor: '#f5e7f0', overflow: 'hidden' },
  heroTint: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#fbedf5d9' },
  heroNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  back: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#fff9fccc', borderWidth: 1, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 25, color: colors.plum, marginTop: -3 },
  city: { backgroundColor: '#fff9fccc', borderWidth: 1, borderColor: '#fff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  cityText: { fontFamily: 'Inter_600SemiBold', color: colors.plum, fontSize: 12 },
  eyebrow: { fontFamily: 'Inter_700Bold', color: colors.plum, fontSize: 11, letterSpacing: 1, marginBottom: 4 },
  heroTitle: { fontFamily: 'Fraunces_400Regular', fontSize: 34, lineHeight: 40, color: colors.ink },
  heroSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: colors.border, padding: 16 },
  button: { minHeight: 52, borderRadius: 14, overflow: 'hidden' },
  gradient: { minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  buttonText: { color: '#fff', fontFamily: 'Inter_700Bold', fontSize: 15, textAlign: 'center', flexShrink: 1 },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddbdd2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  secondaryText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 14, textAlign: 'center', flexShrink: 1 },
  badge: { backgroundColor: '#f7e7ee', borderRadius: 6, alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 4 },
  badgeText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 11 },
});
