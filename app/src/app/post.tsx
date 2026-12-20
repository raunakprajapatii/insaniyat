import { useState } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable, Text, TextInput } from '../flow/localized-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Hero, colors } from '../flow/ui';
import { getDraft, getDraftPhoto, saveDraft, saveDraftPhoto } from '../flow/draft';
import { chooseCasePhoto, type PickedCasePhoto } from '../flow/photo';
import type { CaseDraft, Category } from '../flow/api';
import { BHOPAL_BOUNDS, BHOPAL_CENTER, BHOPAL_MAP_STYLE, MapCredit, MapPin } from '../flow/bhopal-map';
import { useLanguage } from '../flow/language';

export default function Post() {
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const [draft, setDraft] = useState<CaseDraft>({ ...getDraft() });
  const [notice, setNotice] = useState('');
  const [photo, setPhoto] = useState<PickedCasePhoto | null>(getDraftPhoto);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [choosingLocation, setChoosingLocation] = useState(false);
  const [candidateLocation, setCandidateLocation] = useState<CaseDraft['publicLocation']>();
  const [locationNotice, setLocationNotice] = useState('');
  const update = (patch: Partial<CaseDraft>) => { const next = { ...draft, ...patch }; setDraft(next); saveDraft(next); };
  function openLocation() { setCandidateLocation(draft.publicLocation); setLocationNotice(''); setChoosingLocation(true); }
  function confirmLocation() {
    if (!candidateLocation) { setLocationNotice('Tap the map to place an approximate pin first.'); return; }
    update({ publicLocation: candidateLocation });
    setNotice('');
    setChoosingLocation(false);
  }
  async function selectPhoto(source: 'library' | 'camera') {
    if (photoBusy) return;
    setPhotoBusy(true); setNotice('');
    try {
      const next = await chooseCasePhoto(source);
      if (next) { setPhoto(next); saveDraftPhoto(next); }
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not prepare the photo.'); }
    finally { setPhotoBusy(false); }
  }
  function removePhoto() { setPhoto(null); saveDraftPhoto(null); }
  function preview() {
    if (photoBusy) { setNotice('Wait for the photo to finish preparing.'); return; }
    if (!draft.need.trim() || !draft.quantity || !Number.isSafeInteger(Number(draft.quantity)) || Number(draft.quantity) < 1 || !draft.locality.trim() || !draft.landmark.trim() || !draft.preciseAddress.trim() || !draft.publicLocation) {
      setNotice('Add the need, quantity, locality, landmark, private address and approximate map pin before previewing.'); return;
    }
    setNotice('');
    saveDraft(draft);
    router.push('/preview');
  }
  return <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: Math.max(insets.bottom, 16) + 14, gap: 12 }}>
      <Hero eyebrow="Post & alert" title="Post a need" subtitle="Tell your community who needs help and what they need." />
      <Card><Text style={s.section}><Text style={s.number}>01  </Text>What’s needed</Text>
        <Text style={s.label}>Category</Text><View style={s.choices}>{(['people', 'animals'] as Category[]).map(value => <Pressable key={value} onPress={() => update({ category: value })} style={[s.choice, draft.category === value && s.selected]}><Text style={[s.choiceText, draft.category === value && s.selectedText]}>{value === 'people' ? '♡  People' : '♧  Animals'}</Text></Pressable>)}</View>
        <Field label="What is needed?" value={draft.need} onChangeText={value => update({ need: value })} placeholder="e.g. Warm blankets for families" multiline maxLength={300} />
        <View style={s.split}><View style={s.half}><Field label="Quantity" value={draft.quantity} onChangeText={value => update({ quantity: value.replace(/\D/g, '') })} placeholder="e.g. 5" keyboardType="number-pad" /></View><View style={s.half}><Text style={s.label}>Observation time</Text><Pressable onPress={() => update({ observedAt: new Date().toISOString() })} style={s.time}><Text style={s.timeText}>◷  {new Date(draft.observedAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text></Pressable></View></View>
      </Card>
      <Card><Text style={s.section}><Text style={s.number}>02  </Text>Where it’s needed</Text><View style={s.split}><View style={s.half}><Field label="Locality" value={draft.locality} onChangeText={value => update({ locality: value })} placeholder="e.g. TT Nagar" maxLength={100} /></View><View style={s.half}><Field label="Landmark" value={draft.landmark} onChangeText={value => update({ landmark: value })} placeholder="e.g. Near the park" maxLength={120} /></View></View><View style={s.private}><Text style={s.privateTitle}>♙  Private address</Text><Text style={s.privateHint}>Only the locality, landmark and approximate pin appear on the public post.</Text><TextInput accessibilityLabel="Private address" style={s.input} value={draft.preciseAddress} onChangeText={value => update({ preciseAddress: value })} placeholder="Enter the exact address" placeholderTextColor="#776574" maxLength={250} /></View><Text style={s.label}>Approximate public pin</Text><Pressable accessibilityRole="button" accessibilityLabel="Choose approximate location" onPress={openLocation} style={s.locationEntry}><Text style={s.locationEntryTitle}>{draft.publicLocation ? '⌖  Location selected · Change pin' : '⌖  Choose location on map'}</Text>{draft.publicLocation && <View pointerEvents="none" style={s.pinPreview}><Map style={StyleSheet.absoluteFill} androidView="texture" mapStyle={BHOPAL_MAP_STYLE} attribution={false} logo={false} touchRotate={false} touchPitch={false}><Camera initialViewState={{ center: [draft.publicLocation.longitude, draft.publicLocation.latitude], zoom: 13 }} maxBounds={BHOPAL_BOUNDS} minZoom={10} maxZoom={17} /><Marker lngLat={[draft.publicLocation.longitude, draft.publicLocation.latitude]}><MapPin category={draft.category} /></Marker></Map></View>}{draft.publicLocation && <Text style={s.privateHint}>Pin at {draft.publicLocation.latitude.toFixed(4)}° N, {draft.publicLocation.longitude.toFixed(4)}° E</Text>}<Text style={s.privateHint}>Choose a nearby public spot, away from the exact private address.</Text></Pressable></Card>
      <Card><Text style={s.section}><Text style={s.number}>03  </Text>Photo & consent</Text><View style={s.photo}>{photo ? <Image source={{ uri: photo.uri }} style={s.photoPreview} contentFit="cover" accessibilityLabel="Selected request photo" /> : <Text style={s.photoTitle}>▣  No photo selected</Text>}<Text style={s.privateHint}>Optional. Avoid faces or identifying details. The photo appears with the request after publication.</Text><View style={s.photoActions}><Pressable accessibilityRole="button" disabled={photoBusy} onPress={() => selectPhoto('library')} style={s.photoButton}><Text style={s.photoButtonText}>{photoBusy ? 'Preparing…' : 'Choose photo'}</Text></Pressable><Pressable accessibilityRole="button" disabled={photoBusy} onPress={() => selectPhoto('camera')} style={s.photoButton}><Text style={s.photoButtonText}>Take photo</Text></Pressable>{photo && <Pressable accessibilityRole="button" onPress={removePhoto} style={s.photoButton}><Text style={s.photoButtonText}>Remove</Text></Pressable>}</View></View>{draft.category === 'people' && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: draft.consentToShare }} onPress={() => update({ consentToShare: !draft.consentToShare })} style={s.consent}><View style={[s.check, draft.consentToShare && s.checked]}><Text style={{ color: '#fff' }}>{draft.consentToShare ? '✓' : ''}</Text></View><Text style={s.consentText}>I have this person’s permission to share their request. Leave unchecked if permission is uncertain; the request will be held for review.</Text></Pressable>}</Card>
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.notice}>{notice}</Text>}
      <View style={s.footer}><Button label="Preview request" onPress={preview} /><Text style={s.footerText}>Review the public details before submitting.</Text></View>
    </ScrollView>
    {choosingLocation && <Modal visible animationType="slide" onRequestClose={() => setChoosingLocation(false)}>
      <View style={[s.locationModal, { paddingTop: insets.top + 12, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Text style={s.locationTitle}>Choose approximate location</Text>
        <Text style={s.locationHint}>Pan and zoom, then tap a public spot in Bhopal. Your exact address stays private.</Text>
        <View style={s.locationMap}><Map style={StyleSheet.absoluteFill} androidView="texture" mapStyle={BHOPAL_MAP_STYLE} attribution={false} logo={false} touchRotate={false} touchPitch={false} onPress={event => { const [longitude, latitude] = event.nativeEvent.lngLat; if (latitude < 23.05 || latitude > 23.45 || longitude < 77.2 || longitude > 77.65) { setLocationNotice('Choose a location within the Bhopal map area.'); return; } setCandidateLocation({ latitude, longitude }); setLocationNotice(''); }}><Camera initialViewState={{ center: candidateLocation ? [candidateLocation.longitude, candidateLocation.latitude] : BHOPAL_CENTER, zoom: 11 }} maxBounds={BHOPAL_BOUNDS} minZoom={10} maxZoom={17} />{candidateLocation && <Marker lngLat={[candidateLocation.longitude, candidateLocation.latitude]}><MapPin category={draft.category} /></Marker>}</Map></View>
        <MapCredit />
        {!!locationNotice && <Text accessibilityLiveRegion="polite" style={s.notice}>{locationNotice}</Text>}
        <View style={s.locationActions}><View style={s.half}><Button label="Cancel" secondary onPress={() => setChoosingLocation(false)} /></View><View style={s.half}><Button label="Confirm location" onPress={confirmLocation} /></View></View>
      </View>
    </Modal>}
  </KeyboardAvoidingView>;
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof TextInput>) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} style={[s.input, props.multiline && { minHeight: 56, textAlignVertical: 'top' }]} placeholderTextColor="#776574" {...props} /></View>;
}

const s = StyleSheet.create({
  pinPreview: { height: 130, borderRadius: 10, overflow: 'hidden' },
  root: { flex: 1, backgroundColor: colors.canvas }, locationModal: { flex: 1, backgroundColor: colors.canvas, paddingHorizontal: 16, gap: 10 }, locationTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 25 }, locationHint: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 }, locationMap: { flex: 1, minHeight: 250, borderRadius: 16, overflow: 'hidden' }, locationActions: { flexDirection: 'row', gap: 8 }, locationEntry: { minHeight: 68, borderRadius: 12, borderWidth: 1, borderColor: '#ddc9d6', backgroundColor: '#fcf9fb', padding: 12, gap: 4 }, locationEntryTitle: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 13 }, section: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 22, marginBottom: 14 }, number: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 }, label: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginBottom: 6 }, choices: { flexDirection: 'row', gap: 6, marginBottom: 14 }, choice: { flex: 1, minHeight: 34, backgroundColor: '#fcf9fb', borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, selected: { backgroundColor: '#f5e4ed', borderColor: '#c77fa6' }, choiceText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11 }, selectedText: { color: colors.plum }, field: { marginBottom: 12, flex: 1 }, input: { backgroundColor: '#fcf9fb', borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, minHeight: 46, paddingHorizontal: 11, paddingVertical: 10, color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 12 }, split: { flexDirection: 'row', gap: 8 }, half: { flex: 1 }, time: { backgroundColor: '#fcf9fb', borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, minHeight: 46, justifyContent: 'center', paddingHorizontal: 8 }, timeText: { color: colors.plum, fontSize: 11 }, private: { backgroundColor: '#faeef5', padding: 10, borderRadius: 13, gap: 6 }, privateTitle: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, privateHint: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15 }, photo: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#ddc9d6', borderRadius: 11, padding: 12, gap: 7 }, photoTitle: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, photoPreview: { width: '100%', height: 170, borderRadius: 10 }, photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 5 }, photoButton: { borderWidth: 1, borderColor: '#ddbdd2', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#fff' }, photoButtonText: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 11 }, consent: { flexDirection: 'row', gap: 9, marginTop: 15 }, check: { width: 18, height: 18, borderWidth: 1, borderColor: '#b98daa', borderRadius: 4, alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.plum }, consentText: { flex: 1, color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 }, notice: { color: '#a32742', paddingHorizontal: 16, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, footer: { paddingHorizontal: 14, gap: 7 }, footerText: { textAlign: 'center', color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 },
});
