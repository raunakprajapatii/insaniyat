import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Pressable, Text } from './localized-native';
import { getCasePhotoUrl, getOutcomePhotoUrl, type Category } from './api';
import { colors } from './ui';

export function CasePhoto({ id, category, hasPhoto, version, thumbnail = false, kind = 'case' }: { id: string; category: Category; hasPhoto?: boolean; version: number; thumbnail?: boolean; kind?: 'case' | 'outcome' }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!hasPhoto) return;
    let active = true;
    (kind === 'case' ? getCasePhotoUrl(id) : getOutcomePhotoUrl(id)).then(next => { if (active) { setUrl(next); setFailed(false); } })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, hasPhoto, version, retry, kind]);
  const frame = thumbnail ? s.thumbnail : s.photo;
  if (!hasPhoto) return <View style={frame}><Text style={[s.icon, thumbnail && s.smallIcon]}>{category === 'people' ? '♡' : '♧'}</Text></View>;
  if (failed) return <View style={frame}>{thumbnail ? <Text style={s.smallIcon}>↻</Text> : <><Text style={s.message}>Photo could not load.</Text><Pressable accessibilityRole="button" onPress={() => setRetry(value => value + 1)}><Text style={s.retry}>Try again</Text></Pressable></>}</View>;
  if (!url) return <View style={frame}><ActivityIndicator color={colors.plum} size={thumbnail ? 'small' : 'large'} /></View>;
  return <Image source={{ uri: url }} style={frame} contentFit="cover" accessibilityLabel={kind === 'outcome' ? 'Delivery photo' : `${category === 'people' ? 'People' : 'Animal'} request photo`} onError={() => setFailed(true)} />;
}

const s = StyleSheet.create({
  photo: { height: 180, backgroundColor: '#f5e4ed', alignItems: 'center', justifyContent: 'center' },
  thumbnail: { width: 52, height: 52, borderRadius: 10, overflow: 'hidden', backgroundColor: '#f5e4ed', alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 70, color: '#b889a4' },
  smallIcon: { fontSize: 26, color: '#b889a4' },
  message: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12 },
  retry: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12, marginTop: 8 },
});
