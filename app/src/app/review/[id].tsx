import { useCallback, useEffect, useState } from 'react';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable, Text, TextInput } from '../../flow/localized-native';
import { getCapabilities, getCase, reviewCase, type CaseSummary, type ReviewDecision } from '../../flow/api';
import { Badge, Button, Card, Hero, Page, colors } from '../../flow/ui';
import { useLanguage } from '../../flow/language';
import { CasePhoto } from '../../flow/case-photo';

type Sheet = 'approve' | 'clarify' | 'close' | null;
export default function ReviewDetail() {
  const { language } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [closeDecision, setCloseDecision] = useState<'withdraw' | 'duplicate'>('withdraw');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const focused = useIsFocused();
  const refresh = useCallback(async () => {
    if (!id) return;
    const capability = await getCapabilities();
    if (!capability.coordinator) throw new Error('Coordinator access is required.');
    setItem(await getCase(id));
  }, [id]);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.resolve().then(() => { if (active) setLoading(true); return refresh(); }).then(() => { if (active) setNotice(''); })
      .catch(error => { if (active) { setItem(null); setNotice(error instanceof Error ? error.message : 'Could not load this report.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [focused, refresh, reload]);
  function open(next: Sheet) { setReason(''); setCloseDecision('withdraw'); setNotice(''); setSheet(next); }
  async function submit() {
    if (!item || !sheet || busy) return;
    const decision: ReviewDecision = sheet === 'close' ? closeDecision : sheet;
    if (decision !== 'approve' && !reason.trim()) { setNotice('Enter a reason before continuing.'); return; }
    setBusy(true); setNotice('');
    try {
      await reviewCase(item.id, decision, item.version, reason);
      setSheet(null);
      router.back();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save the review.';
      setNotice(message);
      if (/changed|reload/i.test(message)) { setSheet(null); setReload(value => value + 1); }
    } finally { setBusy(false); }
  }
  return <Page><Hero eyebrow="Coordinator review" title="Review report" subtitle="Check the details before deciding what happens next." compact />
    {loading ? <ActivityIndicator color={colors.plum} /> : !item ? <Card><Text style={s.error}>{notice}</Text><Button label="Try again" secondary onPress={() => setReload(value => value + 1)} /></Card> : <>
      <Card>{item.hasPhoto && <><CasePhoto id={item.id} category={item.category} hasPhoto version={item.version} /><View style={{ height: 12 }} /></>}<View style={s.row}><Badge category={item.category} /><Text style={s.status}>{item.state === 'review' ? 'Awaiting review' : item.state}</Text></View>
        <Text translate={false} style={s.title}>{item.need}</Text><Text style={s.muted}>Submitted {new Date(item.createdAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text>
        <View style={s.divider} /><Text style={s.label}>Reported need</Text><Text style={s.body}>{item.quantity} × {item.need}</Text>
        <Text style={s.label}>Observed</Text><Text style={s.body}>{new Date(item.observedAt).toLocaleString(language === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN')}</Text>
      </Card>
      <Card><Text style={s.cardTitle}>Permission and review</Text><Text style={s.body}>{item.category === 'people' ? item.consentToShare ? 'The reporter marked permission to share this request.' : 'Permission to share was not confirmed. Check with the reporter before publishing.' : 'Animal report. Check the location and reported need before publishing.'}</Text></Card>
      <Card><Text style={s.cardTitle}>Location and context</Text><Text style={s.body}>{item.locality}, Bhopal{item.landmark ? ` · ${item.landmark}` : ''}</Text>{!!item.preciseAddress && <Text style={s.private}>Private address: {item.preciseAddress}</Text>}</Card>
      {!!item.flag && <Card><Text style={s.cardTitle}>Why this was flagged</Text><Text translate={false} style={s.body}>{item.flag.reason}</Text></Card>}
      {!!item.clarification && <Card><Text style={s.cardTitle}>Clarification</Text><Text style={s.label}>Question sent</Text><Text translate={false} style={s.body}>{item.clarification.question}</Text>{item.clarification.response ? <><Text style={s.label}>Reporter replied</Text><Text translate={false} style={s.body}>{item.clarification.response}</Text></> : <Text style={s.muted}>Waiting for the reporter to reply.</Text>}</Card>}
      {item.state === 'review' && item.clarification?.status !== 'awaiting_reporter' ? <View style={s.actions}><Button label="Approve & publish" disabled={busy} onPress={() => open('approve')} /><Button label="Ask for clarification" secondary disabled={busy} onPress={() => open('clarify')} /><Button label="Withdraw or mark duplicate" secondary disabled={busy} onPress={() => open('close')} /></View> : <Card><Text style={s.muted}>{item.clarification?.status === 'awaiting_reporter' ? 'Review will continue after the reporter replies.' : 'This report has already been reviewed.'}</Text></Card>}
      {!!notice && !sheet && <Text accessibilityLiveRegion="polite" style={s.error}>{notice}</Text>}
    </>}
    <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => { if (!busy) setSheet(null); }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.overlay}><View style={s.sheet}><ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <Text style={s.sheetTitle}>{sheet === 'approve' ? 'Publish this report?' : sheet === 'clarify' ? 'Ask for clarification' : 'Close this report'}</Text>
        <Text style={s.muted}>{sheet === 'approve' ? 'The request will appear to Bhopal helpers after you confirm.' : sheet === 'clarify' ? 'Explain what needs to be confirmed before this report can be published.' : 'Choose why this report should be closed.'}</Text>
        {sheet === 'close' && <View style={s.choices}>{(['withdraw', 'duplicate'] as const).map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: closeDecision === value }} onPress={() => setCloseDecision(value)} style={[s.choice, closeDecision === value && s.selected]}><Text style={s.choiceText}>{value === 'withdraw' ? 'Withdraw' : 'Mark duplicate'}</Text></Pressable>)}</View>}
        {sheet !== 'approve' && <><Text style={s.label}>{sheet === 'clarify' ? 'Question for the reporter' : 'Reason'}</Text><TextInput accessibilityLabel={sheet === 'clarify' ? 'Question for the reporter' : 'Reason'} value={reason} onChangeText={setReason} maxLength={300} multiline placeholder="Write a clear reason" placeholderTextColor="#8d7b89" style={s.input} /></>}
        {!!notice && <Text accessibilityLiveRegion="polite" style={s.error}>{notice}</Text>}
        <View style={s.sheetActions}><Button label={busy ? 'Saving…' : sheet === 'approve' ? 'Confirm publish' : sheet === 'clarify' ? 'Send question' : 'Confirm decision'} disabled={busy} onPress={submit} /><Button label="Cancel" secondary disabled={busy} onPress={() => setSheet(null)} /></View>
      </ScrollView></View></KeyboardAvoidingView>
    </Modal>
  </Page>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, status: { color: colors.plum, fontFamily: 'Inter_700Bold', fontSize: 11 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 27, marginTop: 13 }, muted: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 }, divider: { borderTopWidth: 1, borderColor: colors.border, marginVertical: 14 }, label: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 12, marginTop: 12 }, body: { color: colors.ink, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, marginTop: 5 }, cardTitle: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 17, marginBottom: 6 }, private: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 9 }, actions: { gap: 9, marginTop: 5, marginBottom: 10 }, error: { color: '#a32742', fontFamily: 'Inter_400Regular', fontSize: 12, marginVertical: 10 }, overlay: { flex: 1, backgroundColor: '#24192299', justifyContent: 'flex-end' }, sheet: { backgroundColor: colors.canvas, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22, maxHeight: '85%' }, sheetTitle: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 27 }, choices: { flexDirection: 'row', gap: 9, marginTop: 18 }, choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 13, flex: 1, alignItems: 'center' }, selected: { borderColor: colors.plum, backgroundColor: colors.blush }, choiceText: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, input: { minHeight: 100, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, marginTop: 8, color: colors.ink, textAlignVertical: 'top', fontFamily: 'Inter_400Regular' }, sheetActions: { gap: 9, marginTop: 20 },
});
