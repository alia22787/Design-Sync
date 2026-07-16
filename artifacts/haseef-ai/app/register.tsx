import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '@/context/AppContext';

function firebaseErrorToArabic(code: string): string {
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'البريد الإلكتروني مستخدم بالفعل، حاول تسجيل الدخول',
    'auth/invalid-email': 'البريد الإلكتروني غير صحيح',
    'auth/weak-password': 'كلمة المرور ضعيفة — يجب أن تكون 6 أحرف على الأقل',
    'auth/network-request-failed': 'خطأ في الاتصال بالشبكة',
    'auth/operation-not-allowed': 'التسجيل بالبريد الإلكتروني غير مفعّل في Firebase Console',
    'auth/too-many-requests': 'محاولات كثيرة، حاول لاحقاً',
  };
  return map[code] ?? `حدث خطأ: ${code || 'غير معروف'}`;
}

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { registerWithEmail } = useAppContext();

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  // ─── Handler ───────────────────────────────────────────────────────────────
  const handleRegister = async () => {
    console.log('[Register] handleRegister called', { name, email, passwordLen: password.length });
    setError('');

    if (!name.trim()) {
      console.log('[Register] validation: name empty');
      setError('يرجى إدخال الاسم الكامل');
      return;
    }
    if (!email.trim()) {
      console.log('[Register] validation: email empty');
      setError('يرجى إدخال البريد الإلكتروني');
      return;
    }
    if (password.length < 6) {
      console.log('[Register] validation: password too short');
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (password !== confirm) {
      console.log('[Register] validation: password mismatch');
      setError('كلمتا المرور غير متطابقتين');
      return;
    }

    console.log('[Register] validation passed — calling registerWithEmail');
    setLoading(true);
    try {
      await registerWithEmail(name.trim(), email.trim(), password);
      console.log('[Register] success — navigating home');
      router.replace('/home');
    } catch (err: any) {
      console.log('[Register] Firebase error:', err?.code, err?.message);
      setError(firebaseErrorToArabic(err?.code ?? ''));
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <LinearGradient colors={['#0B1426', '#0D1E38']} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: topPad + 20, paddingBottom: bottomPad + 24 },
          ]}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
        >
          {/* Back button */}
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { top: topPad + 8 }]}
            accessibilityRole="button"
            accessibilityLabel="رجوع"
          >
            <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
          </Pressable>

          {/* Logo */}
          <View style={styles.logoArea}>
            <View style={styles.logoBadge}>
              <Ionicons name="person-add" size={26} color="#00C853" />
            </View>
            <Text style={styles.logoText}>إنشاء حساب</Text>
          </View>
          <Text style={styles.subtitle}>انضم إلى حصيف وابدأ رحلتك المالية الذكية</Text>

          {/* Fields */}
          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>الاسم الكامل</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color="#4A6080" />
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="مثال: محمد الأحمد"
                placeholderTextColor="#4A6080"
                autoCapitalize="words"
                textAlign="right"
                editable={!loading}
                returnKeyType="next"
              />
            </View>
          </View>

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
                returnKeyType="next"
              />
            </View>
          </View>

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>كلمة المرور</Text>
            <View style={styles.inputRow}>
              <Pressable
                onPress={() => setShowPass(v => !v)}
                accessibilityRole="button"
                accessibilityLabel={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                <Ionicons
                  name={showPass ? 'eye-outline' : 'eye-off-outline'}
                  size={18}
                  color="#4A6080"
                />
              </Pressable>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="6 أحرف على الأقل"
                placeholderTextColor="#4A6080"
                secureTextEntry={!showPass}
                textAlign="right"
                editable={!loading}
                returnKeyType="next"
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
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
            </View>
          </View>

          {/* Error banner */}
          {error !== '' && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color="#FF5252" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Submit — Pressable gives better web click support than TouchableOpacity */}
          <Pressable
            onPress={handleRegister}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="إنشاء الحساب"
            style={({ pressed }) => [
              styles.btn,
              pressed && styles.btnPressed,
              loading && styles.btnLoading,
            ]}
          >
            <Text style={styles.btnText}>
              {loading ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
            </Text>
          </Pressable>

          {/* Login link */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>لديك حساب بالفعل؟ </Text>
            <Pressable
              onPress={() => router.replace('/login')}
              accessibilityRole="link"
            >
              <Text style={styles.loginLink}>تسجيل الدخول</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24 },
  backBtn: {
    position: 'absolute',
    right: 20,
    zIndex: 10,
    padding: 8,
    // Explicit cursor for web
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } as any : {}),
  },
  logoArea: { alignItems: 'center', marginTop: 40, marginBottom: 16, gap: 10 },
  logoBadge: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85440',
    alignItems: 'center', justifyContent: 'center',
  },
  logoText: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  subtitle: {
    fontSize: 15, color: '#8B9BB4', fontFamily: 'Inter_400Regular',
    textAlign: 'center', marginBottom: 28,
  },
  fieldCard: {
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1,
    borderColor: '#1E3050', padding: 16, marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium',
    textAlign: 'right', marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    textAlign: 'right',
    paddingVertical: 4,
    paddingHorizontal: 4,
    writingDirection: 'rtl',
  },
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FF525215', borderWidth: 1, borderColor: '#FF525235',
    borderRadius: 12, padding: 14, marginBottom: 14, justifyContent: 'flex-end',
  },
  errorText: {
    color: '#FF5252', fontSize: 14, fontFamily: 'Inter_500Medium',
    textAlign: 'right', flex: 1,
  },
  btn: {
    backgroundColor: '#00C853', borderRadius: 16,
    paddingVertical: 18, alignItems: 'center',
    marginTop: 10, marginBottom: 20,
    // web cursor
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } as any : {}),
  },
  btnPressed: { opacity: 0.8 },
  btnLoading: { opacity: 0.6 },
  btnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', paddingBottom: 8 },
  loginText: { color: '#8B9BB4', fontSize: 15 },
  loginLink: {
    color: '#00C853', fontSize: 15, fontFamily: 'Inter_600SemiBold',
    ...(Platform.OS === 'web' ? { cursor: 'pointer' } as any : {}),
  },
});
