import { useCallback, useState } from 'react';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, colors, mapImage } from '../flow/ui';
import { listCases, type CaseSummary } from '../flow/api';

type Filter = 'all' | 'people' | 'animals' | 'ngo';

export default function Home() {
  const insets = useSafeAreaInsets();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listCases().then(items => { if (active) { setCases(items); setNotice(''); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load requests.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []));
  const shown = filter === 'all' ? cases : filter === 'ngo' ? [] : cases.filter(item => item.category === filter);
  return <View style={s.root}>
    <Image source={mapImage} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
    <View style={s.mapWash} />
    <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
      <View style={s.topRow}>
        <View style={s.location}><Text style={s.pin}>⌖</Text><View><Text style={s.overline}>YOUR COMMUNITY</Text><Text style={s.city}>Bhopal ⌄</Text></View></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Profile" style={s.profile} onPress={() => router.push('/profile')}><Text style={s.profileText}>♙</Text></Pressable>
      </View>
      <View style={s.quote}><Text style={s.quoteText}>“मदद करने वाले हाथ, प्रार्थना करने वाले होंठों से कहीं बेहतर हैं।”</Text><Text style={s.author}>— Mother Teresa</Text></View>
      <View style={s.mapLabel}><Text style={s.mapLabelText}>⌖  Map preview</Text></View>
      <Text style={s.lake}>Upper Lake</Text><Text style={s.tt}>TT Nagar</Text><Text style={s.arera}>Arera Colony</Text>
      <View style={s.panel}>
        <View style={s.heading}><Text style={s.title}>Nearby requests</Text><Text style={s.count}>{shown.length} requests</Text></View>
        <ScrollView horizontal style={s.filterStrip} showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
          {(['all', 'people', 'animals', 'ngo'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)} style={[s.filter, filter === value && s.activeFilter]}><Text style={[s.filterText, filter === value && s.activeFilterText]}>{value === 'all' ? '⊞  All' : value === 'people' ? '♡  People' : value === 'animals' ? '♧  Animals' : '⌂  NGO'}</Text></Pressable>)}
        </ScrollView>
        {loading ? <ActivityIndicator color={colors.plum} style={s.empty} /> : notice ? <View style={s.empty}><Text style={s.emptyTitle}>Couldn’t load requests</Text><Text style={s.emptyText}>{notice}</Text><Pressable onPress={() => router.replace('/home')}><Text style={s.retry}>Try again</Text></Pressable></View> : shown.length ? <View style={s.list}>{shown.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })} style={s.row}><View style={s.thumb}><Text style={s.thumbText}>{item.category === 'people' ? '♡' : '♧'}</Text></View><View style={s.rowBody}><Badge category={item.category} /><Text style={s.rowTitle} numberOfLines={1}>{item.need}</Text><Text style={s.rowSub} numberOfLines={1}>{item.locality} · Bhopal</Text></View><Text style={s.chevron}>›</Text></Pressable>)}</View> : <View style={s.empty}><View style={s.emptyIcon}><Text style={s.emptyIconText}>⌖</Text></View><Text style={s.emptyTitle}>{filter === 'ngo' ? 'NGO drives are coming soon' : 'No requests nearby'}</Text><Text style={s.emptyText}>{filter === 'ngo' ? 'Organisation posts will appear here once the drive module is ready.' : 'Know someone who needs help?\nPost a request to alert people nearby.'}</Text></View>}
        <View style={s.action}><Button label="＋  Post & alert" onPress={() => router.push('/post')} /><Text style={s.actionHint}>Tell your community what’s needed.</Text></View>
      </View>
    </ScrollView>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#eee9e1' }, mapWash: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: '#f9f3f475' },
  content: { flexGrow: 1, paddingHorizontal: 12, minHeight: 850 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 12 },
  location: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff9fce6', borderRadius: 17, borderWidth: 1, borderColor: '#e8c6da', paddingHorizontal: 10, paddingVertical: 7 },
  pin: { color: colors.plum, fontSize: 28 }, overline: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 0.7 }, city: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 18 },
  profile: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff9fce6', borderWidth: 1, borderColor: '#e8c6da', alignItems: 'center', justifyContent: 'center' }, profileText: { color: colors.plum, fontSize: 25 },
  quote: { backgroundColor: '#fff9fcd9', borderWidth: 1, borderColor: '#fff', borderRadius: 18, marginHorizontal: 12, marginTop: 20, padding: 15 }, quoteText: { fontFamily: 'Fraunces_400Regular', fontSize: 20, lineHeight: 29, color: colors.ink }, author: { color: colors.plum, fontFamily: 'Inter_600SemiBold', marginTop: 6, fontSize: 12 },
  mapLabel: { alignSelf: 'flex-start', backgroundColor: '#fff9fce6', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6, marginTop: 25, marginLeft: 12 }, mapLabelText: { color: colors.muted, fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  lake: { color: '#426a66', marginLeft: 25, marginTop: 12, fontSize: 10, fontFamily: 'Inter_600SemiBold' }, tt: { color: '#594b50', alignSelf: 'center', marginTop: 35, fontSize: 10 }, arera: { color: '#594b50', alignSelf: 'flex-end', marginRight: 55, marginTop: 34, fontSize: 10 },
  panel: { flex: 1, minHeight: 468, marginTop: 22, backgroundColor: '#fff9fdcf', borderWidth: 1, borderColor: '#ffffffc2', borderRadius: 26, padding: 12, boxShadow: '0px 4px 8px #381a3021' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 25 }, count: { color: colors.muted, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  filterStrip: { flexGrow: 0, height: 54 }, filters: { gap: 8, paddingVertical: 10, alignItems: 'center' }, filter: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7 }, activeFilter: { backgroundColor: colors.plum, borderColor: colors.plum }, filterText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, activeFilterText: { color: '#fff' },
  list: { gap: 8 }, row: { minHeight: 76, backgroundColor: '#fff', borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }, thumb: { width: 58, height: 58, borderRadius: 10, backgroundColor: '#f5e7f0', alignItems: 'center', justifyContent: 'center' }, thumbText: { fontSize: 28, color: colors.plum }, rowBody: { flex: 1, gap: 2 }, rowTitle: { fontFamily: 'Inter_600SemiBold', color: colors.ink, fontSize: 14 }, rowSub: { fontFamily: 'Inter_400Regular', color: colors.muted, fontSize: 11 }, chevron: { color: colors.plum, fontSize: 23, paddingHorizontal: 5 },
  empty: { minHeight: 190, backgroundColor: '#fff', borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 18, gap: 8 }, emptyIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#f5e4ed', alignItems: 'center', justifyContent: 'center' }, emptyIconText: { color: colors.plum, fontSize: 26 }, emptyTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23, textAlign: 'center' }, emptyText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center' }, retry: { color: colors.plum, fontFamily: 'Inter_700Bold' },
  action: { marginTop: 'auto', paddingTop: 18, alignItems: 'stretch', gap: 8 }, actionHint: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11, textAlign: 'center' },
});
