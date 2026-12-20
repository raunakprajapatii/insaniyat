import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Pressable, Text } from '../flow/localized-native';
import { Badge, Card, Hero, Page, colors } from '../flow/ui';
import { listReports, type CaseSummary } from '../flow/api';

export default function Reports() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listReports().then(items => { if (active) { setCases(items); setNotice(''); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load your requests.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  function retryLoad() {
    setLoading(true);
    listReports().then(items => { setCases(items); setNotice(''); })
      .catch(error => setNotice(error instanceof Error ? error.message : 'Could not load your requests.'))
      .finally(() => setLoading(false));
  }
  return <Page><Hero eyebrow="Your activity" title="My Requests" subtitle="Check progress and confirm deliveries you reported." />
    {loading ? <ActivityIndicator color={colors.plum} /> : notice ? <Card><Text style={s.muted}>{notice}</Text><Pressable accessibilityRole="button" onPress={retryLoad}><Text style={s.action}>Try again →</Text></Pressable></Card> : cases.length ? cases.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })}><Card style={item.clarificationStatus === 'awaiting_reporter' || item.state === 'awaiting_confirmation' ? s.urgent : undefined}><View style={s.row}><Badge category={item.category} /><Text style={s.status}>{item.clarificationStatus === 'awaiting_reporter' ? 'Reply needed' : item.clarificationStatus === 'answered' ? 'Waiting for review' : label(item.state)}</Text></View><Text translate={false} style={s.title}>{item.need}</Text><Text style={s.muted}>{item.locality} · {item.remaining} still needed</Text>{item.clarificationStatus === 'awaiting_reporter' && <Text style={s.action}>Answer coordinator question →</Text>}{item.state === 'awaiting_confirmation' && <Text style={s.action}>Review delivery →</Text>}</Card></Pressable>) : <Card style={s.empty}><Text style={s.title}>No requests yet</Text><Text style={s.muted}>Requests you post for Bhopal will appear here.</Text></Card>}
  </Page>;
}

function label(state: CaseSummary['state']) { return ({ open: 'Open', review: 'Under review', claimed: 'Claimed', awaiting_confirmation: 'Needs your decision', closed: 'Completed' })[state]; }

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, urgent: { borderColor: '#dcb7ce', backgroundColor: '#fff9fc' }, status: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 11 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23, marginTop: 9 }, muted: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 5 }, action: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12, marginTop: 12 }, empty: { alignItems: 'center', paddingVertical: 36 },
});
