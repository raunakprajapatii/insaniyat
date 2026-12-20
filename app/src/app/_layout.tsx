import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Fraunces_400Regular, Fraunces_400Regular_Italic } from '@expo-google-fonts/fraunces';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../flow/localized-native';
import '../auth/aws';
import { LanguageProvider } from '../flow/language';

export default function Layout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold, Fraunces_400Regular, Fraunces_400Regular_Italic });
  if (error) return <View><Text>Unable to load fonts. Please reopen the app.</Text></View>;
  if (!loaded) return <ActivityIndicator accessibilityLabel="Loading" color="#792655" style={{ flex: 1 }} />;
  return <LanguageProvider><StatusBar style="dark" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fbf7fa' } }} /></LanguageProvider>;
}
