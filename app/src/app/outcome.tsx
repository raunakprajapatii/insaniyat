import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Hero, Page, colors } from '../flow/ui';
import { getCase, type CaseSummary } from '../flow/api';

export default function Outcome() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [item, setItem] = useState<CaseSummary | null>(null);
  const [delivered, setDelivered] = useState('');
  const [quantity, setQuantity] = useState('');
  useEffect(() => { if (id) getCase(id).then(setItem).catch(() => {}); }, [id]);
  const remaining = item ? Math.max(0, item.quantity - (Number(quantity) || 0)) : 0;
  return <Page><Hero eyebrow="Volunteer" title="Record outcome" subtitle="Log what you delivered and what’s still needed." />
    {item ? <Card><Text style={s.caseTitle}>{item.need}</Text><Text style={s.sub}>{item.locality} · {item.quantity} requested</Text></Card> : <Card><Text style={s.sub}>Outcome recording will be available after a request is claimed.</Text></Card>}
    <Card><Text style={s.title}>Delivery details</Text><Text style={s.label}>What was delivered</Text><TextInput style={s.input} accessibilityLabel="What was delivered" value={delivered} onChangeText={setDelivered} placeholder="e.g. Warm blankets" placeholderTextColor="#776574" editable={!!item} /><View style={s.row}><View style={s.half}><Text style={s.label}>Quantity delivered</Text><TextInput style={s.input} accessibilityLabel="Quantity delivered" value={quantity} onChangeText={value => setQuantity(value.replace(/\D/g, ''))} keyboardType="number-pad" editable={!!item} /></View><View style={s.half}><Text style={s.label}>Still needed</Text><View style={s.remaining}><Text style={s.remainingText}>{item ? remaining : '—'}</Text></View></View></View>{item && <Text style={s.partial}>{remaining ? `Partial delivery · ${remaining} still needed` : 'Fully delivered'}</Text>}</Card>
    <Card><Text style={s.title}>Delivery photos</Text><View style={s.photo}><Text style={s.photoText}>＋  Photo upload coming soon</Text></View><Text style={s.sub}>Show the items at handover. Include recognizable people only with their permission.</Text></Card>
    <Button label="➤  Submit outcome · Coming soon" disabled onPress={() => {}} /><Text style={s.footer}>Outcome submission needs the claim and delivery backend.</Text>
  </Page>;
}

const s = StyleSheet.create({
  caseTitle: { color: colors.ink, fontFamily: 'Inter_700Bold', fontSize: 14 }, sub: { color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, marginTop: 5 }, title: { color: colors.ink, fontFamily: 'Fraunces_400Regular', fontSize: 23, marginBottom: 12 }, label: { color: colors.ink, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginBottom: 5 }, input: { minHeight: 46, borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, backgroundColor: '#fcf9fb', padding: 10, marginBottom: 12, color: colors.ink }, row: { flexDirection: 'row', gap: 8 }, half: { flex: 1 }, remaining: { minHeight: 46, borderWidth: 1, borderColor: '#ddc9d6', borderRadius: 11, backgroundColor: '#fcf9fb', justifyContent: 'center', paddingHorizontal: 10 }, remainingText: { color: colors.ink }, partial: { color: '#80543b', backgroundColor: '#f7ebe1', padding: 8, borderRadius: 8, fontFamily: 'Inter_600SemiBold', fontSize: 12 }, photo: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#ddc9d6', borderRadius: 11, minHeight: 85, alignItems: 'center', justifyContent: 'center' }, photoText: { color: colors.plum, fontFamily: 'Inter_600SemiBold', fontSize: 13 }, footer: { textAlign: 'center', color: colors.muted, fontFamily: 'Inter_400Regular', fontSize: 11 },
});
