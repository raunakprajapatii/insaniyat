import { useState } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '../flow/localized-native';
import { Badge, Button, Card, Hero, Page, colors } from '../flow/ui';
import { createCase, getCase, uploadCasePhoto } from '../flow/api';
import { clearDraft, getDraft, getDraftPhoto } from '../flow/draft';
import { useLanguage } from '../flow/language';
import { BHOPAL_BOUNDS, BHOPAL_MAP_STYLE, MapPin } from '../flow/bhopal-map';

export default function Preview() {
  const { language } = useLanguage();
  const [draft] = useState(getDraft);
  const [photo] = useState(getDraftPhoto);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [postedId, setPostedId] = useState<string | null>(null);
  async function submit() {
    if (busy) return;
    setBusy(true); setNotice('');
    try {
      const result = await createCase(draft);
      setPostedId(result.id);
      if (photo && !result.hasPhoto) {
        try { await uploadCasePhoto(result.id, photo.data, result.version); }
        catch (error) {
          const latest = await getCase(result.id).catch(() => null);
          if (!latest?.hasPhoto) throw new Error(`Request posted, but the photo could not upload. ${error instanceof Error ? error.message : 'Try again.'}`);
        }
      }
      clearDraft();
      router.replace({ pathname: '/case/[id]', params: { id: result.id } });
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not submit the request.'); }
    finally { setBusy(false); }
  }
  return <Page><Hero eyebrow="Post & alert" title="Preview request" subtitle="Review what you’ll share before submitting." />
    <Text style={s.visibility}>◉  What Bhopal members will see</Text>
    <Card style={{ padding: 0, overflow: 'hidden' }}><View style={s.photo}>{photo ? <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Selected request photo" /> : <><Text style={s.photoIcon}>▣</Text><Text style={s.photoText}>No photo added</Text></>}</View><View style={s.details}><View style={s.row}><Badge category={draft.category} /><Text style={s.quantity}>▣  {draft.quantity} needed</Text></View><Text translate={false} style={s.title}>{draft.need}</Text><Text style={s.body}>A community member in Bhopal needs <Text translate={false}>{draft.need}</Text>.</Text><Text style={s.place}>⌖  {draft.locality} · {draft.landmark}</Text>{draft.publicLocation && <Text style={s.time}>Approximate pin: {draft.publicLocation.latitude.toFixed(4)}° N, {draft.publicLocation.longitude.toFixed(4)}° E</Text>}<Text style={s.time}>◷  Observed {new Date(draft.observedAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text></View></Card>
    {draft.publicLocation && <Card><Text style={s.privateTitle}>Approximate public pin</Text><View pointerEvents="none" style={s.pinPreview}><Map style={StyleSheet.absoluteFill} androidView="texture" mapStyle={BHOPAL_MAP_STYLE} attribution={false} logo={false} touchRotate={false} touchPitch={false}><Camera initialViewState={{ center: [draft.publicLocation.longitude, draft.publicLocation.latitude], zoom: 13 }} maxBounds={BHOPAL_BOUNDS} minZoom={10} maxZoom={17} /><Marker lngLat={[draft.publicLocation.longitude, draft.publicLocation.latitude]}><MapPin category={draft.category} /></Marker></Map></View></Card>}
    <Card style={s.private}><Text style={s.privateTitle}>♙  Private directions</Text><Text style={s.privateHint}>Not shown in the public post.</Text><Text style={s.address}>⌖  {draft.preciseAddress}</Text></Card>
    {draft.category === 'people' && !draft.consentToShare && <Text style={s.review}>Because permission is uncertain, this request will be held for review and won’t appear publicly yet.</Text>}
    {draft.category === 'animals' && <Text style={s.review}>Animal requests appear publicly as soon as you submit.</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.error}>{notice}</Text>}
    {!!postedId && !!notice && <Button label="View posted request" secondary onPress={() => { clearDraft(); router.replace({ pathname: '/case/[id]', params: { id: postedId } }); }} />}
    <View style={s.actions}><View style={{ width: 116 }}><Button label="✎  Edit" secondary onPress={() => router.back()} /></View><View style={{ flex: 1 }}><Button label={busy ? 'Submitting…' : '➤  Submit'} disabled={busy} onPress={submit} /></View></View>
    {busy && <ActivityIndicator color={colors.plum} />}
    <Text style={s.footer}>Submitting posts this request and alerts Bhopal members if it is approved for publication.</Text>
  </Page>;
}

const s = StyleSheet.create({
  pinPreview: { height: 150, borderRadius: 12, overflow: 'hidden', marginTop: 10 },
  visibility: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 13, marginTop: 2 }, photo: { height: 180, backgroundColor: '#f7e7f0', alignItems: 'center', justifyContent: 'center' }, photoIcon: { color: '#ad7b99', fontSize: 36 }, photoText: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12 }, details: { padding: 16, gap: 8 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, quantity: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 12, backgroundColor: '#faeef5', padding: 7, borderRadius: 8 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 25, lineHeight: 30 }, body: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 }, place: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, time: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12 }, private: { backgroundColor: '#faeef5', borderColor: '#ddbdd2' }, privateTitle: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 17 }, privateHint: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 }, address: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginTop: 10 }, review: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 18 }, error: { color: '#a32742', fontFamily: 'Inter_400Regular', fontSize: 12 }, actions: { flexDirection: 'row', gap: 10, marginTop: 6 }, footer: { textAlign: 'center', color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 },
});
