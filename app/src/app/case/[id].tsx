import { useCallback, useRef, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { Pressable, Text, TextInput } from '../../flow/localized-native';
import { Badge, Button, Card, Hero, Page, colors } from '../../flow/ui';
import { answerClarification, caseAction, flagAnimalCase, getCase, getDirections, uploadCasePhoto, uploadOutcomePhoto, type CaseSummary } from '../../flow/api';
import { newMutationId } from '../../flow/draft';
import { chooseCasePhoto } from '../../flow/photo';
import { CasePhoto } from '../../flow/case-photo';
import { useLanguage } from '../../flow/language';

export default function CaseDetails() {
  const { language } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState('');
  const [consentToShare, setConsentToShare] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const actionIds = useRef<Record<string, string>>({});
  const refresh = useCallback(async () => {
    if (!id) return;
    try { const next = await getCase(id); setItem(next); setConsentToShare(next.consentToShare === true); setNotice(''); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not load request.'); }
  }, [id]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  async function act(action: 'claim' | 'release' | 'decision', extra: Record<string, unknown> = {}) {
    if (!item || busy) return;
    setBusy(true); setNotice('');
    const mutationId = actionIds.current[action] ?? newMutationId();
    actionIds.current[action] = mutationId;
    try {
      await caseAction(item.id, action, { mutationId, expectedVersion: item.version, ...extra });
      delete actionIds.current[action];
      await refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update request.';
      if (/changed|reload/i.test(message)) { delete actionIds.current[action]; await refresh(); }
      setNotice(message);
    } finally { setBusy(false); }
  }

  async function directions() {
    if (!item) return;
    try {
      const address = await getDirections(item.id);
      await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, Bhopal`)}`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not open directions.'); }
  }

  async function sendClarification() {
    if (!item || busy) return;
    if (!reply.trim()) { setNotice('Write a response to the coordinator.'); return; }
    setBusy(true); setNotice('');
    try {
      await answerClarification(item.id, reply, item.version, item.category === 'people' ? consentToShare : undefined);
      setReply('');
      await refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send your response.';
      if (/changed|reload/i.test(message)) await refresh();
      setNotice(message);
    } finally { setBusy(false); }
  }

  async function attachPhoto(source: 'library' | 'camera') {
    if (!item || busy) return;
    setBusy(true); setNotice('');
    try {
      const selected = await chooseCasePhoto(source);
      if (!selected) return;
      await uploadCasePhoto(item.id, selected.data, item.version);
      await refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not upload the photo.';
      if (/changed|reload/i.test(message)) await refresh();
      setNotice(message);
    } finally { setBusy(false); }
  }
  async function attachOutcomePhoto(source: 'library' | 'camera') {
    if (!item?.canUploadOutcomePhoto || busy) return;
    setBusy(true); setNotice('');
    try {
      const selected = await chooseCasePhoto(source);
      if (!selected) return;
      await uploadOutcomePhoto(item.id, selected.data, item.version);
      await refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not upload the delivery photo.';
      if (/changed|reload/i.test(message)) await refresh();
      setNotice(message);
    } finally { setBusy(false); }
  }
  async function flagForReview() {
    if (!item || busy) return;
    if (!flagReason.trim()) { setNotice('Explain why this animal report needs review.'); return; }
    setBusy(true); setNotice('');
    try {
      await flagAnimalCase(item.id, flagReason, item.version);
      setFlagOpen(false);
      if (item.isReporter) await refresh();
      else router.replace('/home');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not flag this report.';
      if (/changed|reload/i.test(message)) await refresh();
      setNotice(message);
    } finally { setBusy(false); }
  }

  const stateLabel = item?.state === 'review' ? item.clarification?.status === 'awaiting_reporter' ? 'Reply needed' : 'Under review' : item?.state === 'closed' ? '✓  Completed' : item?.state === 'awaiting_confirmation' ? '◷  Awaiting confirmation' : item?.claimedByYou ? '✓  Claimed by you' : item?.state === 'claimed' ? 'Claimed' : '○  Open · Help needed';
  const pending = item?.pendingOutcome;
  const nextRemaining = item && pending ? item.remaining - pending.quantityDelivered : null;

  return <Page><Hero title="Request details" compact />
    {!item ? notice ? <Card><Text style={s.error}>{notice}</Text><Pressable onPress={refresh}><Text style={s.retry}>Try again</Text></Pressable></Card> : <ActivityIndicator color={colors.plum} /> : <>
      <Card style={{ padding: 0, overflow: 'hidden' }}><View style={s.details}><View style={s.row}><Badge category={item.category} /><Text style={[s.state, (item.claimedByYou || item.state === 'closed') && s.greenState]}>{stateLabel}</Text></View><Text translate={false} style={s.title}>{item.need}</Text><Text style={s.body}>A Bhopal community member needs <Text translate={false}>{item.need}</Text>.</Text><Text style={s.quantity}>▣  {item.remaining} of {item.quantity} still needed</Text>{item.isReporter && <View style={s.photoActions}><Pressable accessibilityRole="button" disabled={busy} onPress={() => attachPhoto('library')}><Text style={s.photoActionText}>{item.hasPhoto ? 'Replace photo' : 'Add photo'}</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={() => attachPhoto('camera')}><Text style={s.photoActionText}>Take photo</Text></Pressable></View>}</View><CasePhoto id={item.id} category={item.category} hasPhoto={item.hasPhoto} version={item.version} /></Card>
      <Card><Text style={s.cardTitle}>⌖  Location</Text><Text style={s.location}>{item.locality}, Bhopal · {item.landmark}</Text>{item.publicLocation && <Text style={s.helper}>Approximate pin: {item.publicLocation.latitude.toFixed(4)}° N, {item.publicLocation.longitude.toFixed(4)}° E</Text>}<Text style={s.helper}>Only an approximate pin and landmark are public.</Text></Card>
      {!!item.preciseAddress && <Card style={s.clarification}><Text style={s.cardTitle}>Private directions</Text><Text translate={false} style={s.location}>{item.preciseAddress}</Text></Card>}
      {item.isReporter && item.state === 'review' && item.clarification && <Card style={s.clarification}><Text style={s.cardTitle}>Coordinator clarification</Text><Text style={s.helper}>Question</Text><Text translate={false} style={s.location}>{item.clarification.question}</Text>
        {item.clarification.status === 'awaiting_reporter' ? <><Text style={s.helper}>Your response</Text><TextInput accessibilityLabel="Your response to the coordinator" multiline maxLength={1000} value={reply} onChangeText={setReply} placeholder="Answer the question with the details you know" placeholderTextColor="#8d7b89" style={s.replyInput} />
          {item.category === 'people' && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consentToShare }} onPress={() => setConsentToShare(value => !value)} style={s.consentRow}><Text style={s.checkbox}>{consentToShare ? '☑' : '□'}</Text><Text style={s.consentText}>I confirm I have permission to share this request with helpers.</Text></Pressable>}
          <View style={s.replyAction}><Button label={busy ? 'Sending…' : 'Send response'} disabled={busy} onPress={sendClarification} /></View></> : <><Text style={s.helper}>Your response</Text><Text translate={false} style={s.location}>{item.clarification.response}</Text><Text style={s.helper}>The coordinator can now review your answer.</Text></>}
      </Card>}
      <Card><Text style={s.cardTitle}>◷  History</Text>{(item.history?.length ? item.history : [{ action: 'posted', at: item.createdAt }]).map((entry, index) => <View key={`${entry.at}-${index}`}><View style={s.history}><Text style={s.historyText}>{historyLabel(entry.action)}{entry.quantityDelivered ? ` · ${entry.quantityDelivered} delivered` : ''}</Text><Text style={s.historyTime}>{new Date(entry.at).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text></View>{!!entry.reason && <Text translate={false} style={s.helper}>{entry.reason}</Text>}</View>)}</Card>
      {item.claimedByYou && <Card style={s.claimed}><Text style={s.claimedTitle}>✓  Added to My Commitments</Text><Text style={s.claimedText}>You’re assigned until {item.claimExpiresAt ? new Date(item.claimExpiresAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN') : 'the claim expires'}.</Text></Card>}
      {item.state === 'awaiting_confirmation' && pending && (item.isReporter || item.canUploadOutcomePhoto) && <Card style={s.outcome}><Text style={s.cardTitle}>{item.isReporter ? 'Review the delivery' : 'Your delivery'}</Text><Text style={s.location}>{pending.quantityDelivered} × {pending.delivered}</Text><Text style={s.helper}>{nextRemaining} still needed after this delivery.</Text>{pending.hasPhoto && <View style={s.deliveryPhoto}><CasePhoto id={item.id} category={item.category} hasPhoto version={item.version} kind="outcome" /></View>}{item.canUploadOutcomePhoto && <View style={s.photoActions}><Pressable accessibilityRole="button" disabled={busy} onPress={() => attachOutcomePhoto('library')}><Text style={s.photoActionText}>{pending.hasPhoto ? 'Replace delivery photo' : 'Add delivery photo'}</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={() => attachOutcomePhoto('camera')}><Text style={s.photoActionText}>Take photo</Text></Pressable></View>}</Card>}
      {item.category === 'animals' && item.state === 'open' && <Card><Text style={s.cardTitle}>Report a concern</Text><Text style={s.helper}>Flag this animal report if its details need a coordinator to check. It will be hidden from the public list while reviewed.</Text>{flagOpen ? <><TextInput accessibilityLabel="Reason for coordinator review" value={flagReason} onChangeText={setFlagReason} maxLength={300} multiline placeholder="Describe the concern" placeholderTextColor="#8d7b89" style={s.replyInput} /><View style={s.flagActions}><Button label={busy ? 'Sending…' : 'Send for review'} disabled={busy} onPress={flagForReview} /><Button label="Cancel" secondary disabled={busy} onPress={() => setFlagOpen(false)} /></View></> : <View style={s.flagActions}><Button label="Flag for coordinator review" secondary onPress={() => setFlagOpen(true)} /></View>}</Card>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={s.error}>{notice}</Text>}
      <View style={s.footer}>
        {item.state === 'open' && !item.isReporter && <Button label={busy ? 'Claiming…' : '♡  I can help'} disabled={busy} onPress={() => act('claim')} />}
        {item.claimedByYou && <><Button label="⌖  Directions" onPress={directions} /><View style={s.actions}><View style={s.actionHalf}><Button label="Release" secondary disabled={busy} onPress={() => act('release')} /></View><View style={s.actionHalf}><Button label="Record outcome" onPress={() => router.push({ pathname: '/outcome', params: { id: item.id } })} /></View></View></>}
        {item.state === 'awaiting_confirmation' && item.isReporter && pending && <Button label={busy ? 'Saving…' : nextRemaining === 0 ? '✓  Confirm completion' : '↺  Reopen with remaining need'} disabled={busy} onPress={() => act('decision', { decision: nextRemaining === 0 ? 'confirm' : 'reopen', reason: nextRemaining === 0 ? 'Delivery confirmed' : 'More items still needed' })} />}
        {item.state === 'claimed' && !item.claimedByYou && <Text style={s.footerText}>Another member is helping with this request. It will become available again if they release it or their claim expires.</Text>}
        {item.state === 'awaiting_confirmation' && !item.isReporter && <Text style={s.footerText}>The reporter is reviewing the recorded delivery.</Text>}
        {item.state === 'closed' && <Text style={s.footerText}>This request is complete. Its history remains available.</Text>}
      </View>
    </>}
  </Page>;
}

function historyLabel(action: string) {
  const labels: Record<string, string> = { posted: '▤  Request posted', flagged: '⚑  Animal report flagged for review', claim: '✓  Request claimed', claim_replaced_after_expiry: '✓  Claimed after expiry', release: '↺  Claim released', outcome: '▣  Delivery recorded', reopened: '↺  Request reopened', closed: '✓  Request completed', review_approve: '✓  Request approved', review_clarify: '◷  Coordinator asked for clarification', clarification_reply: '↗  Reporter answered clarification', review_withdraw: 'Request withdrawn', review_duplicate: 'Request marked duplicate' };
  return labels[action] ?? action.replaceAll('_', ' ');
}

const s = StyleSheet.create({
  details: { padding: 15, gap: 8 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, state: { backgroundColor: '#f7ebe1', color: '#80543b', fontFamily: 'Inter_700Bold', fontSize: 11, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 }, greenState: { backgroundColor: '#e5f0eb', color: '#356459' }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 26, lineHeight: 32 }, body: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 }, quantity: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, photoActions: { flexDirection: 'row', gap: 18, marginTop: 4 }, photoActionText: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 12 }, cardTitle: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 7 }, location: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, helper: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 8 }, history: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 8 }, historyText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 11, flex: 1 }, historyTime: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 10, maxWidth: 110, textAlign: 'right' }, footer: { marginTop: 'auto', gap: 8 }, footerText: { color: colors.muted, textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 11 }, error: { color: '#a32742', fontFamily: 'Inter_400Regular', fontSize: 12 }, retry: { color: colors.plum, marginTop: 12, fontFamily: 'Inter_700Bold' }, claimed: { backgroundColor: '#e5f0eb', borderColor: '#c1d9ca' }, claimedTitle: { color: '#356459', fontFamily: 'Inter_700Bold', fontSize: 14 }, claimedText: { color: '#356459', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 }, outcome: { backgroundColor: '#fff9fc' }, deliveryPhoto: { marginTop: 12, borderRadius: 12, overflow: 'hidden' }, flagActions: { gap: 8, marginTop: 12 }, actions: { flexDirection: 'row', gap: 10 }, actionHalf: { flex: 1 }, clarification: { borderColor: '#dcb7ce', backgroundColor: '#fff9fc' }, replyInput: { minHeight: 100, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: '#fff', padding: 12, marginTop: 8, color: colors.ink, textAlignVertical: 'top', fontFamily: 'Inter_400Regular' }, consentRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 14 }, checkbox: { color: colors.plum, fontSize: 23 }, consentText: { color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, flex: 1 }, replyAction: { marginTop: 16 },
});
