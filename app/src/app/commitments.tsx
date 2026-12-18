import { Card, Hero, Page, colors } from '../flow/ui';
import { StyleSheet, Text, View } from 'react-native';

export default function Commitments() {
  return <Page><Hero eyebrow="Volunteer" title="My Commitments" subtitle="Track the requests you’ve agreed to help with." />
    <View style={s.heading}><Text style={s.title}>Current commitments</Text><Text style={s.count}>0 active</Text></View>
    <Card style={s.empty}><Text style={s.emptyIcon}>♡</Text><Text style={s.emptyTitle}>No commitments yet</Text><Text style={s.emptyText}>The claim feature is being built. Requests you agree to help with will appear here.</Text></Card>
    <Card style={s.tip}><Text style={s.tipTitle}>▣  Before you record</Text><Text style={s.tipText}>Photograph the items delivered. Ask permission before including anyone who can be recognized.</Text></Card>
  </Page>;
}

const s = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23 }, count: { color: '#356459', backgroundColor: '#e5f0eb', borderRadius: 7, overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 4, fontFamily: 'Inter_700Bold', fontSize: 11 }, empty: { alignItems: 'center', paddingVertical: 42, gap: 8 }, emptyIcon: { fontSize: 38, color: colors.plum }, emptyTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 24 }, emptyText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, textAlign: 'center' }, tip: { marginTop: 2 }, tipTitle: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 13 }, tipText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 },
});
