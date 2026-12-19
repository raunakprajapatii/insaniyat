import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, colors } from '../flow/ui';
import { listCases, listReports, type CaseSummary } from '../flow/api';
import { CasePhoto } from '../flow/case-photo';
import { BHOPAL_BOUNDS, BHOPAL_CENTER, BHOPAL_MAP_STYLE, MapCredit, MapPin } from '../flow/bhopal-map';

type Filter = 'all' | 'people' | 'animals';

export default function Home() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pendingReplies, setPendingReplies] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    listCases().then(items => { if (active) { setCases(items); setNotice(''); } })
      .catch(error => { if (active) setNotice(error instanceof Error ? error.message : 'Could not load requests.'); })
      .finally(() => { if (active) setLoading(false); });
    listReports().then(items => { if (active) setPendingReplies(items.filter(item => item.clarificationStatus === 'awaiting_reporter').length); })
      .catch(() => { if (active) setPendingReplies(0); });
    return () => { active = false; };
  }, []));
  const shown = filter === 'all' ? cases : cases.filter(item => item.category === filter);
  return <View style={s.root}>
    <Map style={StyleSheet.absoluteFill} androidView="texture" mapStyle={BHOPAL_MAP_STYLE} attribution={false} logo={false} touchRotate={false} touchPitch={false} accessibilityLabel="Bhopal requests map">
      <Camera initialViewState={{ center: BHOPAL_CENTER, zoom: 11.5, padding: { top: insets.top + 145, bottom: Math.max(height * 0.48, 250) + 12, left: 12, right: 12 } }} maxBounds={BHOPAL_BOUNDS} minZoom={10} maxZoom={17} />
      {shown.filter(item => item.publicLocation && item.state !== 'closed').map(item => <Marker key={item.id} id={item.id} lngLat={[item.publicLocation!.longitude, item.publicLocation!.latitude]} onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })}><MapPin category={item.category} /></Marker>)}
    </Map>
    <View pointerEvents="box-none" style={[s.overlay, { paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 12) }]}>
    <View style={s.header} onStartShouldSetResponder={() => true}>
    <View style={s.topRow}>
      <View style={s.location}><Text style={s.pin}>⌖</Text><View><Text style={s.overline}>YOUR COMMUNITY</Text><Text style={s.city}>Bhopal</Text></View></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" style={s.profile} onPress={() => router.push('/profile')}><Text style={s.profileText}>♙</Text></Pressable>
    </View>
    <View style={s.quote}><Text style={s.quoteText}>“मदद करने वाले हाथ, प्रार्थना करने वाले होंठों से कहीं बेहतर हैं।”</Text><Text style={s.author}>— Mother Teresa</Text></View>
    </View>
    <View pointerEvents="box-none" style={s.mapGap}>
      <View style={s.mapLabel}><Text style={s.mapLabelText}>Drag and zoom the map · tap a pin for details</Text><MapCredit /></View>
    </View>
    <View style={s.panel} onStartShouldSetResponder={() => true}>
      {pendingReplies > 0 && <Pressable accessibilityRole="button" onPress={() => router.push('/reports')} style={s.replyBanner}><Text style={s.replyBannerText}>{pendingReplies === 1 ? 'Your request needs a reply' : `${pendingReplies} requests need your reply`}  →</Text></Pressable>}
      <View style={s.heading}><Text style={s.title}>Nearby requests</Text><Text style={s.count}>{shown.length} requests</Text></View>
      <View style={s.filters}>{(['all', 'people', 'animals'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)} style={[s.filter, filter === value && s.activeFilter]}><Text style={[s.filterText, filter === value && s.activeFilterText]}>{value === 'all' ? '⊞  All' : value === 'people' ? '♡  People' : '♧  Animals'}</Text></Pressable>)}</View>
      <ScrollView style={s.results} contentContainerStyle={s.resultsContent}>
        {loading ? <ActivityIndicator color={colors.plum} style={s.empty} /> : notice ? <View style={s.empty}><Text style={s.emptyTitle}>Couldn’t load requests</Text><Text style={s.emptyText}>{notice}</Text><Pressable onPress={() => router.replace('/home')}><Text style={s.retry}>Try again</Text></Pressable></View> : shown.length ? shown.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })} style={s.row}><CasePhoto id={item.id} category={item.category} hasPhoto={item.hasPhoto} version={item.version} thumbnail /><View style={s.rowBody}><Badge category={item.category} /><Text style={s.rowTitle} numberOfLines={1}>{item.need}</Text><Text style={s.rowSub} numberOfLines={1}>{item.locality} · {item.state === 'open' ? `${item.remaining} needed` : item.state.replaceAll('_', ' ')}</Text></View><Text style={s.chevron}>›</Text></Pressable>) : <View style={s.empty}><Text style={s.emptyTitle}>No requests nearby</Text><Text style={s.emptyText}>Know someone who needs help? Post a request to alert people nearby.</Text></View>}
      </ScrollView>
      <Button label="＋  Post & alert" onPress={() => router.push('/post')} />
    </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8f3f5' },
  overlay: { flex: 1, paddingHorizontal: 12 },
  header: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff9fc', borderRadius: 17, borderWidth: 1, borderColor: '#e8c6da', paddingHorizontal: 10, paddingVertical: 7 },
  pin: { color: colors.plum, fontSize: 28 }, overline: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 10, letterSpacing: 0.7 }, city: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 18 },
  profile: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff9fc', borderWidth: 1, borderColor: '#e8c6da', alignItems: 'center', justifyContent: 'center' }, profileText: { color: colors.plum, fontSize: 25 },
  quote: { backgroundColor: '#fff9fc', borderWidth: 1, borderColor: '#fff', borderRadius: 18, padding: 12 }, quoteText: { fontFamily: 'Fraunces_400Regular', fontSize: 18, lineHeight: 25, color: colors.ink }, author: { color: colors.plum, fontFamily: 'Inter_600SemiBold', marginTop: 4, fontSize: 11 },
  mapGap: { flex: 1, minHeight: 90 },
  mapLabel: { position: 'absolute', top: 8, left: 8, backgroundColor: '#fff9fce8', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 }, mapLabelText: { color: colors.muted, fontFamily: 'Inter_600SemiBold', fontSize: 10 },
  panel: { height: '48%', minHeight: 250, backgroundColor: '#fff9fce8', borderRadius: 24, padding: 12, gap: 8 },
  replyBanner: { backgroundColor: '#f7e7f0', borderColor: '#dcb7ce', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  replyBannerText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23 }, count: { color: colors.muted, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  filters: { flexDirection: 'row', gap: 7 }, filter: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 }, activeFilter: { backgroundColor: colors.plum, borderColor: colors.plum }, filterText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11 }, activeFilterText: { color: '#fff' },
  results: { flex: 1 }, resultsContent: { gap: 8, paddingBottom: 6 }, row: { minHeight: 70, backgroundColor: '#fff', borderRadius: 15, borderWidth: 1, borderColor: colors.border, padding: 7, flexDirection: 'row', alignItems: 'center', gap: 9 }, rowBody: { flex: 1, gap: 2 }, rowTitle: { fontFamily: 'Inter_600SemiBold', color: colors.ink, fontSize: 13 }, rowSub: { fontFamily: 'Inter_400Regular', color: colors.muted, fontSize: 11 }, chevron: { color: colors.plum, fontSize: 23, paddingHorizontal: 5 },
  empty: { minHeight: 125, backgroundColor: '#fff', borderRadius: 18, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 8 }, emptyTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 20, textAlign: 'center' }, emptyText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }, retry: { color: colors.plum, fontFamily: 'Inter_700Bold' },
});
