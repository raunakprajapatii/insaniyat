import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { Image } from 'expo-image';
import { BlurTargetView, BlurView } from 'expo-blur';
import { ActivityIndicator, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Pressable, Text } from '../flow/localized-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, colors } from '../flow/ui';
import { listCases, listReports, type CaseSummary } from '../flow/api';
import { CasePhoto } from '../flow/case-photo';
import { BHOPAL_BOUNDS, BHOPAL_CENTER, BHOPAL_MAP_STYLE, MapCredit } from '../flow/bhopal-map';
import { profilePhotoRequest, profileRequest } from '../auth/aws';

type Filter = 'all' | 'people' | 'animals';
const icons = {
  location: require('../../assets/figma/home/location.svg'), profile: require('../../assets/figma/home/profile.svg'),
  explore: require('../../assets/figma/home/explore.svg'), all: require('../../assets/figma/home/all.svg'),
  people: require('../../assets/figma/home/heart.svg'), animals: require('../../assets/figma/home/paw.svg'),
  next: require('../../assets/figma/home/next.svg'), down: require('../../assets/figma/home/down.svg'),
  peopleMarker: require('../../assets/figma/home/people-marker.svg'), animalsMarker: require('../../assets/figma/home/animal-marker.svg'),
  peopleBadge: require('../../assets/figma/home/people-badge.svg'), animalsBadge: require('../../assets/figma/home/animal-badge.svg'),
};

export default function Home() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [pendingReplies, setPendingReplies] = useState(0);
  const [profilePhoto, setProfilePhoto] = useState('');
  const requestId = useRef(0);
  const mapTarget = useRef<React.ElementRef<typeof BlurTargetView> | null>(null);
  const refreshCases = useCallback(() => {
    const id = ++requestId.current;
    setLoading(true);
    return listCases().then(items => {
      if (id === requestId.current) { setCases(items); setNotice(''); }
    }).catch(error => {
      if (id === requestId.current) setNotice(error instanceof Error ? error.message : 'Could not load requests.');
    }).finally(() => {
      if (id === requestId.current) setLoading(false);
    });
  }, []);
  useFocusEffect(useCallback(() => {
    let active = true;
    void refreshCases();
    listReports().then(items => { if (active) setPendingReplies(items.filter(item => item.clarificationStatus === 'awaiting_reporter').length); })
      .catch(() => { if (active) setPendingReplies(0); });
    profileRequest('GET').then(async profile => {
      if (profile.hasPhoto) {
        const url = await profilePhotoRequest('GET') as string;
        if (active) setProfilePhoto(url);
      } else if (active) setProfilePhoto('');
    }).catch(() => {});
    return () => { active = false; requestId.current++; };
  }, [refreshCases]));
  const shown = filter === 'all' ? cases : cases.filter(item => item.category === filter);
  return <View style={s.root}>
    <BlurTargetView ref={mapTarget} style={StyleSheet.absoluteFill}>
    <Map style={StyleSheet.absoluteFill} androidView="texture" mapStyle={BHOPAL_MAP_STYLE} attribution={false} logo={false} touchRotate={false} touchPitch={false} accessibilityLabel="Bhopal requests map">
      <Camera initialViewState={{ center: BHOPAL_CENTER, zoom: 11.5, padding: { top: insets.top + 125, bottom: Math.max(height * 0.49, 330) + 12, left: 12, right: 12 } }} maxBounds={BHOPAL_BOUNDS} minZoom={10} maxZoom={17} />
      {shown.filter(item => item.publicLocation && item.state !== 'closed').map(item => <Marker key={item.id} id={item.id} lngLat={[item.publicLocation!.longitude, item.publicLocation!.latitude]} onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })}><View style={[s.marker, item.category === 'animals' && s.animalMarker]}><Image source={item.category === 'people' ? icons.peopleMarker : icons.animalsMarker} style={s.markerIcon} contentFit="contain" /></View></Marker>)}
    </Map>
    </BlurTargetView>
    <View pointerEvents="box-none" style={[s.overlay, { paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 10) }]}>
    <View style={s.header} onStartShouldSetResponder={() => true}>
    <View style={s.topRow}>
      <View style={s.location}><View style={s.locationBadge}><Image source={icons.location} style={s.locationIcon} contentFit="contain" /></View><View><Text style={s.overline}>YOUR COMMUNITY</Text><View style={s.cityRow}><Text style={s.city}>Bhopal</Text><Image source={icons.down} style={s.downIcon} contentFit="contain" /></View></View></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" style={s.profile} onPress={() => router.push('/profile')}>{profilePhoto ? <Image source={{ uri: profilePhoto }} style={s.profileImage} contentFit="cover" /> : <Image source={icons.profile} style={s.profileIcon} contentFit="contain" />}</Pressable>
    </View>
    <MapCredit />
    </View>
    <View pointerEvents="box-none" style={s.mapGap}>
      <View style={s.mapInstruction}><Image source={icons.explore} style={s.smallIcon} contentFit="contain" /><Text style={s.mapInstructionText}>Explore map</Text></View>
    </View>
    <View style={s.panel} onStartShouldSetResponder={() => true}>
      <BlurView pointerEvents="none" blurTarget={mapTarget} blurMethod="dimezisBlurView" intensity={25} tint="light" style={s.panelBlur} />
      {pendingReplies > 0 && <Pressable accessibilityRole="button" onPress={() => router.push('/reports')} style={s.replyBanner}><Text style={s.replyBannerText}>{pendingReplies === 1 ? 'Your request needs a reply' : `${pendingReplies} requests need your reply`}  →</Text></Pressable>}
      <View style={s.heading}><Text style={s.title}>Nearby requests</Text><View style={s.headingActions}><Text style={s.count}>{shown.length} requests</Text><Pressable accessibilityRole="button" accessibilityLabel="Refresh requests" accessibilityState={{ disabled: loading, busy: loading }} disabled={loading} onPress={() => void refreshCases()} style={s.refreshButton}><Text style={s.refreshText}>{loading ? 'Refreshing…' : '↻ Refresh'}</Text></Pressable></View></View>
      <View style={s.filters}>{(['all', 'people', 'animals'] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: filter === value }} onPress={() => setFilter(value)} style={[s.filter, filter === value && s.activeFilter]}><Image source={icons[value]} style={s.smallIcon} contentFit="contain" tintColor={filter === value ? '#fff' : colors.plum} /><Text style={[s.filterText, filter === value && s.activeFilterText]}>{value === 'all' ? 'All' : value === 'people' ? 'People' : 'Animals'}</Text></Pressable>)}</View>
      <ScrollView style={s.results} contentContainerStyle={s.resultsContent}>
        {loading ? <ActivityIndicator color={colors.plum} style={s.empty} /> : notice ? <View style={s.empty}><Text style={s.emptyTitle}>Couldn’t load requests</Text><Text style={s.emptyText}>{notice}</Text><Pressable accessibilityRole="button" onPress={() => void refreshCases()}><Text style={s.retry}>Try again</Text></Pressable></View> : shown.length ? shown.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/case/[id]', params: { id: item.id } })} style={s.row}><CasePhoto id={item.id} category={item.category} hasPhoto={item.hasPhoto} version={item.version} thumbnail /><View style={s.rowBody}><View style={[s.badge, item.category === 'animals' && s.animalBadge]}><Image source={item.category === 'people' ? icons.peopleBadge : icons.animalsBadge} style={s.badgeIcon} contentFit="contain" /><Text style={[s.badgeText, item.category === 'animals' && s.animalBadgeText]}>{item.category === 'people' ? 'People' : 'Animals'}</Text></View><Text translate={false} style={s.rowTitle} numberOfLines={1}>{item.need}</Text><Text style={s.rowSub} numberOfLines={1}>{item.locality} · {item.state === 'open' ? `${item.remaining} needed` : item.state.replaceAll('_', ' ')}</Text></View><Image source={icons.next} style={s.nextIcon} contentFit="contain" /></Pressable>) : <View style={s.empty}><Text style={s.emptyTitle}>No requests nearby</Text><Text style={s.emptyText}>Know someone who needs help? Post a request to alert people nearby.</Text></View>}
      </ScrollView>
      <View style={s.dock}><Button label="＋  Post & alert" onPress={() => router.push('/post')} /><Text style={s.dockHint}>Share a photo and let your community know.</Text></View>
    </View>
    </View>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8f3f5' },
  overlay: { flex: 1, paddingHorizontal: 12 },
  header: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff9fd80', borderRadius: 18, borderWidth: 1, borderColor: '#ffffffc2', paddingLeft: 4, paddingRight: 10, paddingVertical: 3 },
  locationBadge: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: '#e7ccd9', backgroundColor: '#ffffffe0', alignItems: 'center', justifyContent: 'center' },
  locationIcon: { width: 16, height: 18 }, cityRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, downIcon: { width: 8, height: 5 },
  overline: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1, lineHeight: 12 }, city: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 21 },
  profile: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff8fcdb', borderWidth: 1, borderColor: '#e5c7d8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, profileImage: { width: 46, height: 46 }, profileIcon: { width: 16, height: 17 },
  mapInstruction: { position: 'absolute', top: '43%', left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fffffff5', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 6 }, mapInstructionText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 15 },
  mapGap: { flex: 1, minHeight: 90 },
  panel: { height: '50%', minHeight: 340, backgroundColor: '#fff9fd80', borderRadius: 26, borderWidth: 1, borderColor: '#ffffffc2', padding: 11, paddingTop: 15, gap: 10, overflow: 'hidden', shadowColor: '#381a30', shadowOpacity: 0.13, shadowRadius: 8, elevation: 4 }, panelBlur: { ...StyleSheet.absoluteFill },
  smallIcon: { width: 12, height: 12 }, nextIcon: { width: 6, height: 10 }, markerIcon: { width: 13, height: 13 },
  marker: { width: 31, height: 31, borderRadius: 16, borderWidth: 1, borderColor: '#fff', backgroundColor: colors.plum, alignItems: 'center', justifyContent: 'center' }, animalMarker: { backgroundColor: '#356459' },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#f7e7ee', borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 }, badgeIcon: { width: 9, height: 9 }, badgeText: { fontFamily: 'Inter_700Bold', fontSize: 10, lineHeight: 12, color: colors.plum }, animalBadge: { backgroundColor: '#e5f0eb' }, animalBadgeText: { color: '#356459' },
  dock: { gap: 7 }, dockHint: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, color: colors.muted },
  replyBanner: { backgroundColor: '#f7e7f0', borderColor: '#dcb7ce', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  replyBannerText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, headingActions: { alignItems: 'flex-end', gap: 5 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 22, flexShrink: 1 }, count: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, refreshButton: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 15, borderWidth: 1, borderColor: '#fff', backgroundColor: '#f3d5e5d9' }, refreshText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 },
  filters: { flexDirection: 'row', gap: 7 }, filter: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 32, justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#fff', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 6 }, activeFilter: { backgroundColor: colors.plum, borderColor: '#fff' }, filterText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11 }, activeFilterText: { color: '#fff' },
  results: { flex: 1 }, resultsContent: { gap: 8, paddingBottom: 6 }, row: { minHeight: 76, backgroundColor: '#fff', borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }, rowBody: { flex: 1, gap: 3 }, rowTitle: { fontFamily: 'Inter_600SemiBold', color: colors.ink, fontSize: 14 }, rowSub: { fontFamily: 'Inter_400Regular', color: colors.muted, fontSize: 11 }, chevron: { color: colors.plum, fontSize: 25, paddingHorizontal: 5 },
  empty: { minHeight: 125, backgroundColor: '#fff', borderRadius: 18, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 8 }, emptyTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 20, textAlign: 'center' }, emptyText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }, retry: { color: colors.plum, fontFamily: 'Inter_700Bold' },
});
