import { Linking, StyleSheet, View } from 'react-native';
import { Pressable, Text } from './localized-native';
import type { Category } from './api';

export const BHOPAL_CENTER: [number, number] = [77.4126, 23.2599];
export const BHOPAL_MAP_STYLE = 'https://tiles.openfreemap.org/styles/positron';
export const BHOPAL_BOUNDS: [number, number, number, number] = [77.15, 23.05, 77.65, 23.45];

export function MapPin({ category }: { category: Category }) {
  return <View style={[styles.pin, category === 'animals' && styles.animalPin]}><Text style={styles.pinText}>{category === 'people' ? '♡' : '♧'}</Text></View>;
}

export function MapCredit() {
  return <Pressable accessibilityRole="link" accessibilityLabel="Map data by OpenStreetMap contributors, tiles by OpenFreeMap" onPress={() => Linking.openURL('https://openfreemap.org/')} style={styles.credit}><Text style={styles.creditText}>© OpenFreeMap · © OpenStreetMap contributors</Text></Pressable>;
}

const styles = StyleSheet.create({
  pin: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: '#fff', backgroundColor: '#792655', alignItems: 'center', justifyContent: 'center', elevation: 3 },
  animalPin: { backgroundColor: '#356459' },
  pinText: { color: '#fff', fontSize: 21, lineHeight: 25 },
  credit: { alignSelf: 'flex-start', backgroundColor: '#fff9fcee', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6 },
  creditText: { color: '#352031', fontSize: 10 },
});
