import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, Hero, Page, colors } from '../../flow/ui';
import { getCase, type CaseSummary } from '../../flow/api';

export default function CaseDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!id) return;
    let active = true;
    getCase(id).then(value => { if (active) setItem(value); }).catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load request.'); });
    return () => { active = false; };
  }, [id]);
  return <Page><Hero title="Request details" compact />
    {!item ? notice ? <Card><Text style={s.error}>{notice}</Text></Card> : <ActivityIndicator color={colors.plum} /> : <>
      <Card style={{ padding: 0, overflow: 'hidden' }}><View style={s.photo}><Text style={s.photoIcon}>{item.category === 'people' ? '♡' : '♧'}</Text></View><View style={s.details}><View style={s.row}><Badge category={item.category} /><Text style={[s.state, item.state === 'review' && { backgroundColor: '#faeef5', color: colors.plum }, item.claimedByYou && { backgroundColor: '#e5f0eb', color: '#356459' }]}>{item.state === 'review' ? 'Under review' : item.claimedByYou ? '✓  Claimed by you' : '○  Open · Help needed'}</Text></View><Text style={s.title}>{item.need}</Text><Text style={s.body}>A Bhopal community member needs {item.need.toLowerCase()}.</Text><Text style={s.quantity}>▣  {item.quantity} needed</Text></View></Card>
      <Card><Text style={s.cardTitle}>⌖  Location</Text><Text style={s.location}>{item.locality}, Bhopal · {item.landmark}</Text><Text style={s.helper}>{item.preciseAddress ? `Private directions: ${item.preciseAddress}` : 'Exact directions will be shared through the claim flow when it is available.'}</Text></Card>
      <Card><Text style={s.cardTitle}>◷  History</Text>{item.claimedByYou && <View style={s.history}><Text style={s.historyText}>✓  You claimed this request</Text><Text style={s.historyTime}>Recently</Text></View>}<View style={s.history}><Text style={s.historyText}>▤  Request posted</Text><Text style={s.historyTime}>{new Date(item.createdAt).toLocaleString()}</Text></View><View style={s.history}><Text style={s.historyText}>◷  Need observed</Text><Text style={s.historyTime}>{new Date(item.observedAt).toLocaleString()}</Text></View></Card>
      {item.claimedByYou && <Card style={s.claimed}><Text style={s.claimedTitle}>✓  Added to My Commitments</Text><Text style={s.claimedText}>You’re assigned to help with this request.</Text></Card>}
      {item.state === 'open' && <View style={s.footer}><Button label="♡  I can help · Coming soon" disabled onPress={() => {}} /><Text style={s.footerText}>Claiming and My Commitments will be enabled when their backend is ready.</Text></View>}
    </>}
  </Page>;
}

const s = StyleSheet.create({
  photo: { height: 180, backgroundColor: '#f5e4ed', alignItems: 'center', justifyContent: 'center' }, photoIcon: { fontSize: 70, color: '#b889a4' }, details: { padding: 15, gap: 8 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, state: { backgroundColor: '#f7ebe1', color: '#80543b', fontFamily: 'Inter_700Bold', fontSize: 11, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 26, lineHeight: 32 }, body: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 }, quantity: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, cardTitle: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 7 }, location: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, helper: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 8 }, history: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 8 }, historyText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11 }, historyTime: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 }, footer: { marginTop: 'auto', gap: 8 }, footerText: { color: colors.muted, textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 11 }, claimed: { backgroundColor: '#e5f0eb', borderColor: '#c1d9ca' }, claimedTitle: { color: '#356459', fontFamily: 'Inter_700Bold', fontSize: 14 }, claimedText: { color: '#356459', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 }, error: { color: '#a32742' },
});
