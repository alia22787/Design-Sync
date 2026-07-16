import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useAppContext } from '@/context/AppContext';

export default function Index() {
  const { isLoading, isLoggedIn } = useAppContext();

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: '#0B1426' }} />;
  }

  if (!isLoggedIn) {
    return <Redirect href="/splash" />;
  }

  return <Redirect href="/home" />;
}
