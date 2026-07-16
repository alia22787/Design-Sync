import { Alert, Platform } from 'react-native';

/**
 * Alert.alert is a no-op on react-native-web — use the browser alert there.
 * Use for simple informational alerts (single OK button).
 */
export function showAlert(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${title}\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
