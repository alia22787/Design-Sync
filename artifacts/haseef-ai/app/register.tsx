import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

function firebaseErrorToArabic(code: string): string {
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'البريد الإلكتروني مستخدم بالفعل، حاول تسجيل الدخول',
    'auth/invalid-email': 'البريد الإلكتروني غير صحيح',
    'auth/weak-password': 'كلمة المرور ضعيفة — يجب أن تكون 6 أحرف على الأقل',
    'auth/network-request-failed': 'خطأ في الاتصال بالشبكة',
    'auth/operation-not-allowed': 'التسجيل بالبريد الإلكتروني غير مفعّل',
  };
  return map[code] ?? 'حدث خطأ غير متوقع، حاول مرة أخرى';
}

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');          // ← inline error, replaces Alert
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { registerWithEmail } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const handleRegister = async () => {
    console.log('[Register] button pressed');
    setError('');

    // ── Validation ────────────────────────────────────────────────────────────
    if (!name.trim()) {
      console.log('[Register] validation failed: name empty');
      setError('يرجى إدخال الاسم الكامل');
      return;
    }
    if (!email.trim()) {
      console.log('[Register] validation failed: email empty');
      setError('يرجى إدخال البريد الإلكتروني');
      return;
    }
    if (!password.trim()) {
      console.log('[Register] validation failed: password empty');
      setError('يرجى إدخال كلمة المرور');
      return;
    }
    if (password.length < 6) {
      console.log('[Register] validation failed: password too short');
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (password !== confirm) {
      console.log('[Register] validation failed: passwords do not match');
      setError('كلمتا المرور غير متطابقتين');
      return;
    }

    // ── Attempt registration ──────────────────────────────────────────────────
    console.log('[Register] validation passed — calling registerWithEmail');
    setLoading(true);
    try {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await registerWithEmail(name.trim(), email.trim(), password);
      console.log('[Register] registerWithEmail succeeded — navigating to /home');
      router.replace('/home');
    } catch (err: any) {
      console.log('[Register] registerWithEmail threw:', err?.code, err?.message);
      setError(firebaseErrorToArabic(err?.code ?? ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0B1426', '#0D1E38']} style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: topPad + 20, paddingBottom: bottomPad + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { top: topPad + 8 }]}>
            <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.logoArea}>
            <View style={styles.logoBadge}>
              <Ionicons name="person-add" size={26} color="#00C853" />
            </View>
            <Text style={styles.logoText}>إنشاء حساب</Text>
          </View>
          <Text style={styles.subtitle}>انضم إلى حصيف وابدأ رحلتك المالية الذكية</Text>

          {[
            { label: 'الاسم الكامل', value: name, onChange: setName, icon: 'person-outline', placeholder: 'مثال: محمد الأحمد', type: 'default' as const },
            { label: 'البريد الإلكتروني', value: email, onChange: setEmail, icon: 'mail-outline', placeholder: 'example@email.com', type: 'email-address' as const },
          ].map((field) => (
            <View key={field.label} style={styles.fieldCard}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <View style={styles.inputRow}>
                <Ionicons name={field.icon as any} size={18} color="#4A6080" />
                <TextInput
                  style={styles.input}
                  value={field.value}
                  onChangeText={field.onChange}
                  placeholder={field.placeholder}
                  placeholderTextColor="#4A6080"
                  keyboardType={field.type}
                  autoCapitalize="none"
                  textAlign="right"
                  editable={!loading}
                />
              </View>
            </View>
          ))}

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>كلمة المرور</Text>
            <View style={styles.inputRow}>
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Ionicons name={showPass ? 'eye-outline' : 'eye-off-outline'} size={18} color="#4A6080" />
              </TouchableOpacity>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="6 أحرف على الأقل"
                placeholderTextColor="#4A6080"
                secureTextEntry={!showPass}
                textAlign="right"
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>تأكيد كلمة المرور</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color="#4A6080" />
              <TextInput
                style={styles.input}
                value={confirm}
                onChangeText={setConfirm}
                placeholder="••••••••"
                placeholderTextColor="#4A6080"
                secureTextEntry={!showPass}
                textAlign="right"
                editable={!loading}
              />
            </View>
          </View>

          {/* ── Inline error banner ─────────────────────────────────────────── */}
          {error !== '' && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color="#FF5252" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.btn, loading && { opacity: 0.7 }]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.btnText}>{loading ? 'جاري الإنشاء...' : 'إنشاء الحساب'}</Text>
          </TouchableOpacity>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>لديك حساب بالفعل؟ </Text>
            <TouchableOpacity onPress={() => router.replace('/login')}>
              <Text style={styles.loginLink}>تسجيل الدخول</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 24, minHeight: '100%' },
  backBtn: { position: 'absolute', right: 20, zIndex: 10, padding: 4 },
  logoArea: { alignItems: 'center', marginTop: 40, marginBottom: 16, gap: 10 },
  logoBadge: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85440',
    alignItems: 'center', justifyContent: 'center',
  },
  logoText: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  subtitle: { fontSize: 15, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'center', marginBottom: 28 },
  fieldCard: {
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1,
    borderColor: '#1E3050', padding: 16, marginBottom: 12,
  },
  fieldLabel: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', marginBottom: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, color: '#FFFFFF', fontSize: 16, fontFamily: 'Inter_400Regular', textAlign: 'right', paddingVertical: 0 },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FF525218', borderWidth: 1, borderColor: '#FF525240',
    borderRadius: 12, padding: 12, marginBottom: 12,
    justifyContent: 'flex-end',
  },
  errorText: { color: '#FF5252', fontSize: 14, fontFamily: 'Inter_500Medium', textAlign: 'right', flex: 1 },
  btn: { backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 10, marginBottom: 20 },
  btnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
  loginRow: { flexDirection: 'row', justifyContent: 'center' },
  loginText: { color: '#8B9BB4', fontSize: 15 },
  loginLink: { color: '#00C853', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
