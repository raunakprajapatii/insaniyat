import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Pressable, Text, TextInput } from '../flow/localized-native';
import { Button, Card, Hero, Page, colors } from '../flow/ui';
import { caseAction, getCase, uploadOutcomePhoto, type CaseSummary } from '../flow/api';
import { newMutationId } from '../flow/draft';
import { chooseCasePhoto, type PickedCasePhoto } from '../flow/photo';

export default function Outcome() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [delivered, setDelivered] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photo, setPhoto] = useState<PickedCasePhoto | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const mutationId = useRef(newMutationId());
  useEffect(() => { if (id) getCase(id).then(setItem).catch(error => setNotice(error instanceof Error ? error.message : 'Could not load request.')); }, [id]);
  const remaining = item ? Math.max(0, item.remaining - (Number(quantity) || 0)) : 0;
  async function selectPhoto(source: 'library' | 'camera') {
    if (photoBusy || busy) return;
    setPhotoBusy(true); setNotice('');
    try { const picked = await chooseCasePhoto(source); if (picked) setPhoto(picked); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not prepare the photo.'); }
    finally { setPhotoBusy(false); }
  }
  async function submit() {
    if (!item?.claimedByYou || busy || photoBusy) return;
    const amount = Number(quantity);
    if (!delivered.trim() || !Number.isSafeInteger(amount) || amount < 1 || amount > item.remaining) { setNotice('Enter what was delivered and a quantity no greater than what is still needed.'); return; }
    setBusy(true); setNotice('');
    try {
      const saved = await caseAction(item.id, 'outcome', { mutationId: mutationId.current, expectedVersion: item.version, delivered: delivered.trim(), quantityDelivered: amount });
      if (photo) {
        try { await uploadOutcomePhoto(item.id, photo.data, saved.version); }
        catch (error) {
          const latest = await getCase(item.id).catch(() => null);
          if (!latest?.pendingOutcome?.hasPhoto) {
            if (latest) setItem(latest);
            setSubmitted(true);
            setNotice(`Outcome saved, but the delivery photo could not upload. Open the request to add it there. ${error instanceof Error ? error.message : ''}`);
            return;
          }
        }
      }
      router.replace({ pathname: '/case/[id]', params: { id: item.id } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not record the outcome.';
      setNotice(message);
      if (/changed|reload/i.test(message)) { mutationId.current = newMutationId(); getCase(item.id).then(setItem).catch(() => {}); }
    } finally { setBusy(false); }
  }
  return <Page><Hero eyebrow="Volunteer" title="Record outcome" subtitle="Log what you delivered and what’s still needed." />
    {item ? <Card><Text translate={false} style={s.caseTitle}>{item.need}</Text><Text style={s.sub}>{item.locality} · {item.remaining} still needed</Text></Card> : <Card><Text style={s.sub}>Open a claimed request to record its outcome.</Text></Card>}
    <Card><Text style={s.title}>Delivery details</Text><Text style={s.label}>What was delivered</Text><TextInput style={s.input} accessibilityLabel="What was delivered" value={delivered} onChangeText={setDelivered} placeholder="e.g. Warm blankets" placeholderTextColor="#776574" editable={!!item?.claimedByYou} maxLength={300} /><View style={s.row}><View style={s.half}><Text style={s.label}>Quantity delivered</Text><TextInput style={s.input} accessibilityLabel="Quantity delivered" value={quantity} onChangeText={value => setQuantity(value.replace(/\D/g, ''))} keyboardType="number-pad" editable={!!item?.claimedByYou} /></View><View style={s.half}><Text style={s.label}>Still needed</Text><View style={s.remaining}><Text style={s.remainingText}>{item ? Math.max(0, item.remaining - (Number(quantity) || 0)) : '—'}</Text></View></View></View>{item && <Text style={s.partial}>{remaining ? `Partial delivery · ${remaining} still needed` : 'Fully delivered'}</Text>}</Card>
    <Card><Text style={s.title}>Delivery photo</Text><View style={s.photo}>{photo ? <Image source={{ uri: photo.uri }} style={s.photoPreview} contentFit="cover" accessibilityLabel="Selected delivery photo" /> : <Text style={s.photoText}>Optional photo of what was delivered</Text>}<View style={s.photoActions}><Pressable accessibilityRole="button" disabled={photoBusy || busy || submitted} onPress={() => selectPhoto('library')}><Text style={s.photoActionText}>{photoBusy ? 'Preparing…' : 'Choose photo'}</Text></Pressable><Pressable accessibilityRole="button" disabled={photoBusy || busy || submitted} onPress={() => selectPhoto('camera')}><Text style={s.photoActionText}>Take photo</Text></Pressable>{photo && !submitted && <Pressable accessibilityRole="button" disabled={busy} onPress={() => setPhoto(null)}><Text style={s.photoActionText}>Remove</Text></Pressable>}</View></View><Text style={s.sub}>Show the items at handover. Include recognizable people only with their permission.</Text></Card>
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.error}>{notice}</Text>}
    {submitted ? <Button label="Open request" onPress={() => router.replace({ pathname: '/case/[id]', params: { id: item!.id } })} /> : <Button label={busy ? 'Submitting…' : '➤  Submit outcome'} disabled={!item?.claimedByYou || busy || photoBusy} onPress={submit} />}<Text style={s.footer}>Submitting sends the delivery to the reporter for confirmation.</Text>
  </Page>;
}

const s = StyleSheet.create({
  caseTitle: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 14 }, sub: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23, marginBottom: 12 }, label: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginBottom: 5 }, input: { minHeight: 46, borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, backgroundColor: '#fcf9fb', padding: 10, marginBottom: 12, color: colors.ink }, row: { flexDirection: 'row', gap: 8 }, half: { flex: 1 }, remaining: { minHeight: 46, borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, justifyContent: 'center', paddingHorizontal: 10 }, remainingText: { color: colors.ink }, partial: { color: '#80543b', backgroundColor: '#f7ebe1', padding: 8, borderRadius: 8, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, photo: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#ddc9d6', borderRadius: 11, minHeight: 85, padding: 12, gap: 10 }, photoText: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 13 }, photoPreview: { width: '100%', height: 170, borderRadius: 10 }, photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 }, photoActionText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 }, footer: { textAlign: 'center', color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 }, error: { color: '#a32742', fontFamily: 'Inter_400Regular', fontSize: 12 },
});
