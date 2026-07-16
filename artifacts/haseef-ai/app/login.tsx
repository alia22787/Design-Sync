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
    'auth/user-not-found': 'لا يوجد حساب بهذا البريد الإلكتروني',
    'auth/wrong-password': 'كلمة المرور غير صحيحة',
    'auth/invalid-credential': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    'auth/invalid-email': 'البريد الإلكتروني غير صحيح',
    'auth/too-many-requests': 'محاولات كثيرة متكررة، حاول لاحقاً',
    'auth/network-request-failed': 'خطأ في الاتصال بالشبكة',
    'auth/user-disabled': 'هذا الحساب معطّل',
  };
  return map[code] ?? 'حدث خطأ غير متوقع، حاول مرة أخرى';
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');          // ← inline error, replaces Alert
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loginWithEmail } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const handleLogin = async () => {
    console.log('[Login] button pressed');
    setError('');

    // ── Validation ────────────────────────────────────────────────────────────
    if (!email.trim()) {
      console.log('[Login] validation failed: email empty');
      setError('يرجى إدخال البريد الإلكتروني');
      return;
    }
    if (!password.trim()) {
      console.log('[Login] validation failed: password empty');
      setError('يرجى إدخال كلمة المرور');
      return;
    }

    // ── Attempt login ─────────────────────────────────────────────────────────
    console.log('[Login] validation passed — calling loginWithEmail');
    setLoading(true);
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await loginWithEmail(email.trim(), password);
      console.log('[Login] loginWithEmail succeeded — navigating to /home');
      router.replace('/home');
    } catch (err: any) {
      console.log('[Login] loginWithEmail threw:', err?.code, err?.message);
      setError(firebaseErrorToArabic(err?.code ?? ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0B1426', '#0D1E38']} style={styles.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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
              <Ionicons name="trending-up" size={28} color="#00C853" />
            </View>
            <Text style={styles.logoText}>حصيف</Text>
          </View>

          <Text style={styles.title}>تسجيل الدخول</Text>
          <Text style={styles.subtitle}>أهلاً بعودتك. سجّل دخولك للمتابعة</Text>

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>البريد الإلكتروني</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color="#4A6080" />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="example@email.com"
                placeholderTextColor="#4A6080"
                keyboardType="email-address"
                autoCapitalize="none"
                textAlign="right"
                editable={!loading}
              />
            </View>
          </View>

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>كلمة المرور</Text>
            <View style={styles.inputRow}>
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={18} color="#4A6080" />
              </TouchableOpacity>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#4A6080"
                secureTextEntry={!showPassword}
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
            style={[styles.loginBtn, loading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <Text style={styles.loginBtnText}>جاري التحقق...</Text>
              : <Text style={styles.loginBtnText}>تسجيل الدخول</Text>
            }
          </TouchableOpacity>

          <View style={styles.registerRow}>
            <Text style={styles.registerText}>ليس لديك حساب؟ </Text>
            <TouchableOpacity onPress={() => router.push('/register')}>
              <Text style={styles.registerLink}>إنشاء حساب</Text>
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
  logoArea: { alignItems: 'center', marginTop: 40, marginBottom: 28, gap: 10 },
  logoBadge: {
    width: 60, height: 60, borderRadius: 18,
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85440',
    alignItems: 'center', justifyContent: 'center',
  },
  logoText: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 6 },
  subtitle: { fontSize: 15, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginBottom: 28 },
  fieldCard: {
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1,
    borderColor: '#1E3050', padding: 16, marginBottom: 14,
  },
  fieldLabel: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', marginBottom: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1, color: '#FFFFFF', fontSize: 16, fontFamily: 'Inter_400Regular',
    textAlign: 'right', paddingVertical: 0,
  },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FF525218', borderWidth: 1, borderColor: '#FF525240',
    borderRadius: 12, padding: 12, marginBottom: 14,
    justifyContent: 'flex-end',
  },
  errorText: { color: '#FF5252', fontSize: 14, fontFamily: 'Inter_500Medium', textAlign: 'right', flex: 1 },
  loginBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 18,
    alignItems: 'center', marginTop: 8, marginBottom: 20,
  },
  loginBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
  registerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  registerText: { color: '#8B9BB4', fontSize: 15, fontFamily: 'Inter_400Regular' },
  registerLink: { color: '#00C853', fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
