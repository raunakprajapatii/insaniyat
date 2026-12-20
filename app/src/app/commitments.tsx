import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Pressable, Text } from '../flow/localized-native';
import { Badge, Button, Card, Hero, Page, colors } from '../flow/ui';
import { listCommitments, type CaseSummary } from '../flow/api';

export default function Commitments() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [pastCases, setPastCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listCommitments().then(items => { if (active) { setCases(items.cases); setPastCases(items.pastCases); setNotice(''); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load commitments.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  function retryLoad() {
    setLoading(true);
    listCommitments().then(items => { setCases(items.cases); setPastCases(items.pastCases); setNotice(''); })
      .catch(error => setNotice(error instanceof Error ? error.message : 'Could not load commitments.'))
      .finally(() => setLoading(false));
  }
  return <Page><Hero eyebrow="Volunteer" title="My Commitments" subtitle="Track the requests you’ve agreed to help with." />
    <View style={s.heading}><Text style={s.title}>Current commitments</Text><Text style={s.count}>{cases.length} active</Text></View>
    {loading ? <ActivityIndicator color={colors.plum} /> : notice ? <Card><Text style={s.emptyText}>{notice}</Text><Pressable accessibilityRole="button" onPress={retryLoad}><Text style={s.detailLink}>Try again →</Text></Pressable></Card> : cases.length ? cases.map(item => <Card key={item.id} style={{ padding: 0, overflow: 'hidden' }}><View style={s.illustration}><Text style={s.icon}>{item.category === 'people' ? '♡' : '♧'}</Text></View><View style={s.cardBody}><View style={s.badges}><Badge category={item.category} /><Text style={s.claimed}>✓  Claimed by you</Text></View><Text translate={false} style={s.caseTitle}>{item.need}</Text><Text style={s.caseMeta}>⌖  {item.locality}, Bhopal · {item.landmark}</Text><Text style={s.caseMeta}>▣  {item.remaining} still needed</Text><View style={s.next}><Text style={s.nextTitle}>NEXT STEP</Text><Text style={s.nextText}>Record what you delivered after your visit.</Text></View><Button label="▤  Record outcome" onPress={() => router.push({ pathname: '/outcome', params: { id: item.id } })} /><Pressable onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })}><Text style={s.detailLink}>View request and directions →</Text></Pressable></View></Card>) : pastCases.length ? null : <Card style={s.empty}><Text style={s.icon}>♡</Text><Text style={s.emptyTitle}>No commitments yet</Text><Text style={s.emptyText}>Open a Bhopal request and tap “I can help” to reserve a visit.</Text></Card>}
    {pastCases.length > 0 && <><Text style={s.title}>Previous commitments</Text>{pastCases.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })}><Card><View style={s.badges}><Badge category={item.category} /><Text style={s.claimed}>{item.commitmentStatus === 'completed' ? 'Completed' : item.commitmentStatus === 'partial' ? 'Partial delivery' : item.commitmentStatus === 'released' ? 'Released' : 'Awaiting confirmation'}</Text></View><Text translate={false} style={s.caseTitle}>{item.need}</Text><Text style={s.caseMeta}>{item.locality} · {item.remaining} still needed</Text><Text style={s.detailLink}>View request →</Text></Card></Pressable>)}</>}
    <Card><Text style={s.tipTitle}>▣  Before you record</Text><Text style={s.emptyText}>Photograph the items delivered. Ask permission before including anyone who can be recognized.</Text></Card>
  </Page>;
}

const s = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23 }, count: { color: '#356459', backgroundColor: '#e5f0eb', borderRadius: 7, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 4, fontFamily: 'Inter_700Bold', fontSize: 11 }, empty: { alignItems: 'center', paddingVertical: 42, gap: 8 }, icon: { fontSize: 40, color: colors.plum }, emptyTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 24 }, emptyText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, textAlign: 'center' }, illustration: { height: 88, backgroundColor: '#f5e4ed', alignItems: 'center', justifyContent: 'center' }, cardBody: { padding: 14, gap: 8 }, badges: { flexDirection: 'row', justifyContent: 'space-between' }, claimed: { backgroundColor: '#e5f0eb', color: '#356459', padding: 6, borderRadius: 7, fontFamily: 'Inter_700Bold', fontSize: 11 }, caseTitle: { fontFamily: 'Fraunces_400Regular', fontSize: 25, color: colors.ink }, caseMeta: { fontFamily: 'Inter_600SemiBold', color: colors.muted, fontSize: 12 }, next: { backgroundColor: '#faeef5', padding: 10, borderRadius: 11 }, nextTitle: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 10 }, nextText: { color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 }, detailLink: { textAlign: 'center', color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, tipTitle: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 13, marginBottom: 4 },
});
