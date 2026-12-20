import { useEffect, useState } from 'react';
import { router, useIsFocused } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Pressable, Text } from '../../flow/localized-native';
import { getCapabilities, listReviewCases, type ReviewQueueItem } from '../../flow/api';
import { Badge, Button, Card, Hero, Page, colors } from '../../flow/ui';
import { useLanguage } from '../../flow/language';

export default function ReviewQueue() {
  const { language } = useLanguage();
  const [cases, setCases] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const focused = useIsFocused();
  const prioritized = [...cases].sort((a, b) => {
    const priority = (item: ReviewQueueItem) => item.clarificationStatus === 'answered' ? 0 : item.clarificationStatus === 'awaiting_reporter' ? 3 : item.flagged ? 1 : 2;
    return priority(a) - priority(b) || b.createdAt.localeCompare(a.createdAt);
  });
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.resolve().then(async () => {
      if (active) setLoading(true);
      const capabilities = await getCapabilities();
      if (!capabilities.coordinator) throw new Error('Coordinator access is required.');
      return listReviewCases();
    }).then(items => { if (active) { setCases(items); setNotice(''); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load the review queue.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [focused, reload]);
  return <Page><Hero eyebrow="Coordinator workspace" title="Review queue" subtitle="Review submitted reports from Bhopal." />
    <View style={s.heading}><Text style={s.section}>Awaiting review</Text><Text style={s.count}>{cases.length}</Text></View>
    {loading ? <ActivityIndicator accessibilityLabel="Loading review queue" color={colors.plum} /> : notice ? <Card><Text style={s.muted}>{notice}</Text><View style={s.action}><Button label="Try again" secondary onPress={() => setReload(value => value + 1)} /></View></Card> : prioritized.length ? prioritized.map(item => <Card key={item.id}>
      <View style={s.row}><Badge category={item.category} /><Text style={s.date}>{new Date(item.createdAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text></View>
      <Text translate={false} style={s.title}>{item.need}</Text><Text style={s.muted}>⌖  {item.locality}, Bhopal{item.landmark ? ` · ${item.landmark}` : ''}</Text>
      <Text style={s.status}>{item.clarificationStatus === 'awaiting_reporter' ? 'Waiting for reporter' : item.clarificationStatus === 'answered' ? 'Reporter replied · ready to review' : item.flagged ? 'Flagged animal report' : 'Ready to review'}</Text>
      <View style={s.action}><Button label="Review report →" secondary onPress={() => router.push({ pathname: '/review/[id]', params: { id: item.id } })} /></View>
    </Card>) : <Card style={s.empty}><Text style={s.title}>All caught up</Text><Text style={s.muted}>New reports that need review will appear here.</Text></Card>}
    <Pressable accessibilityRole="button" style={s.refresh} onPress={() => setReload(value => value + 1)}><Text style={s.refreshText}>Refresh queue</Text></Pressable>
  </Page>;
}

const s = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 5 }, section: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 17 }, count: { color: colors.plum, backgroundColor: colors.blush, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3, fontFamily: 'Inter_700Bold', fontSize: 12 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, date: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23, marginTop: 12 }, muted: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 }, status: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 11, marginTop: 10 }, action: { marginTop: 16 }, empty: { alignItems: 'center', paddingVertical: 34 }, refresh: { alignItems: 'center', padding: 14 }, refreshText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 },
});
