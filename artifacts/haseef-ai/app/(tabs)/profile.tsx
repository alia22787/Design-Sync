import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert, ActivityIndicator, Image,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useAppContext, Profile } from '@/context/AppContext';
import { showAlert } from '@/utils/alert';

const GOALS = [
  { key: 'house', label: 'منزل', icon: 'home-outline' },
  { key: 'car', label: 'سيارة', icon: 'car-outline' },
  { key: 'marriage', label: 'زواج', icon: 'heart-outline' },
  { key: 'investment', label: 'استثمار', icon: 'trending-up-outline' },
  { key: 'travel', label: 'سفر', icon: 'airplane-outline' },
  { key: 'emergency', label: 'طوارئ', icon: 'shield-outline' },
];

// ─── Reusable field (uniform 56px input row, M3-style filled field) ──────────

function NumField({ label, value, onChange, icon, disabled, required, suffix = 'ريال', placeholder = '0.00', grow }: {
  label: string; value: string; onChange: (v: string) => void; icon: string;
  disabled?: boolean; required?: boolean; suffix?: string | null; placeholder?: string; grow?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[f.field, grow && f.fieldGrow]}>
      <View style={f.labelRow}>
        {required && <Text style={f.requiredMark}>*</Text>}
        <Text style={f.label}>{label}</Text>
      </View>
      <View style={[f.inputBox, focused && f.inputBoxFocused]}>
        {suffix ? <Text style={f.currency}>{suffix}</Text> : null}
        <TextInput
          style={f.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#4A6080"
          keyboardType="numeric"
          textAlign="right"
          editable={!disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      <View style={f.iconBox} pointerEvents="none">
        <Ionicons name={icon as any} size={18} color={focused ? '#00C853' : '#4A6080'} />
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  field: { marginBottom: 16 },
  fieldGrow: { flex: 1 },
  labelRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginBottom: 8 },
  label: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', letterSpacing: 0.2 },
  requiredMark: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_700Bold' },
  inputBox: {
    height: 56, backgroundColor: '#152038', borderRadius: 14,
    borderWidth: 1, borderColor: '#1E3050',
    flexDirection: 'row', alignItems: 'center',
    paddingLeft: 14, paddingRight: 58, gap: 10,
  },
  inputBoxFocused: { borderColor: '#00C853', backgroundColor: '#16233D' },
  currency: { color: '#4A6080', fontSize: 13, fontFamily: 'Inter_400Regular' },
  input: { flex: 1, minWidth: 0, color: '#FFFFFF', fontSize: 17, fontFamily: 'Inter_600SemiBold', textAlign: 'right', paddingVertical: 0, height: '100%' },
  iconBox: {
    position: 'absolute', right: 11, bottom: 11,
    width: 34, height: 34, borderRadius: 10, backgroundColor: '#1E305060',
    alignItems: 'center', justifyContent: 'center',
  },
});

// ─── Section wrapper (title + icon + card) ────────────────────────────────────

function Section({ title, icon, children, subtitle }: {
  title: string; icon: string; children: React.ReactNode; subtitle?: string;
}) {
  return (
    <View style={sec.wrap}>
      <View style={sec.headerRow}>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={sec.title}>{title}</Text>
          {subtitle ? <Text style={sec.subtitle}>{subtitle}</Text> : null}
        </View>
        <View style={sec.iconBox}>
          <Ionicons name={icon as any} size={16} color="#00C853" />
        </View>
      </View>
      <View style={sec.card}>{children}</View>
    </View>
  );
}

const sec = StyleSheet.create({
  wrap: { marginBottom: 24 },
  headerRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, marginBottom: 12 },
  iconBox: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#00C85318', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  subtitle: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 2 },
  card: {
    backgroundColor: '#0F1A30', borderRadius: 18, borderWidth: 1, borderColor: '#1E3050',
    padding: 16, paddingBottom: 0,
  },
});

export default function ProfileScreen() {
  const { profile, updateProfile, user, logout, uploadProfileImage } = useAppContext();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  // Responsive: two-column field rows on tablet/desktop, capped content width
  const isWide = width >= 700;
  const contentMaxWidth = Math.min(width, 720);

  const [salary, setSalary] = useState('');
  const [extraIncome, setExtraIncome] = useState('');
  const [expenses, setExpenses] = useState('');
  const [commitments, setCommitments] = useState('');
  const [savings, setSavings] = useState('');
  const [age, setAge] = useState('25');
  const [goal, setGoal] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saved, setSaved] = useState(false);

  // Sync form from real-time profile
  useEffect(() => {
    if (!profile) return;
    setSalary(profile.salary > 0 ? profile.salary.toString() : '');
    setExtraIncome(profile.extraIncome > 0 ? profile.extraIncome.toString() : '');
    setExpenses(profile.expenses > 0 ? profile.expenses.toString() : '');
    setCommitments(profile.commitments > 0 ? profile.commitments.toString() : '');
    setSavings(profile.savings > 0 ? profile.savings.toString() : '');
    setAge(profile.age > 0 ? profile.age.toString() : '25');
    setGoal(profile.goal ?? '');
  }, [profile]);

  const handleSave = async () => {
    if (!salary.trim()) {
      showAlert('تنبيه', 'يرجى إدخال الراتب الشهري');
      return;
    }
    const p: Profile = {
      salary: parseFloat(salary) || 0,
      extraIncome: parseFloat(extraIncome) || 0,
      expenses: parseFloat(expenses) || 0,
      commitments: parseFloat(commitments) || 0,
      savings: parseFloat(savings) || 0,
      age: parseInt(age) || 25,
      goal,
    };
    setSaving(true);
    try {
      await updateProfile(p);
      // Haptics is unsupported on web — never let it break the save flow
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      console.error('save profile failed:', err);
      showAlert('خطأ', 'تعذّر حفظ الملف الشخصي، حاول مرة أخرى');
    } finally {
      setSaving(false);
    }
  };

  const handleImagePick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert('إذن مرفوض', 'يرجى السماح للتطبيق بالوصول إلى مكتبة الصور');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploadingImage(true);
    try {
      await uploadProfileImage(result.assets[0].uri);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      showAlert('خطأ', 'تعذّر رفع الصورة، حاول مرة أخرى');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      // Alert.alert with buttons is a no-op on web — use the browser confirm dialog
      if (typeof window !== 'undefined' && window.confirm('هل تريد تسجيل الخروج؟')) {
        logout();
      }
      return;
    }
    Alert.alert('تسجيل الخروج', 'هل تريد تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'خروج', style: 'destructive', onPress: logout },
    ]);
  };

  const initials = user?.name?.charAt(0)?.toUpperCase() ?? 'م';
  const rowStyle = isWide ? styles.fieldRowWide : undefined;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity
          onPress={handleLogout}
          style={styles.logoutBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="log-out-outline" size={20} color="#FF4444" />
        </TouchableOpacity>
        <View style={styles.headerTextArea}>
          <Text style={styles.headerTitle}>الملف المالي</Text>
          <View style={styles.headerSubRow}>
            <Text style={styles.headerSub}>بياناتك محفوظة على السحابة بشكل آمن</Text>
            <Ionicons name="lock-closed" size={11} color="#8B9BB4" />
          </View>
        </View>

        {/* Profile image */}
        <TouchableOpacity style={styles.avatarBtn} onPress={handleImagePick} disabled={uploadingImage}>
          {uploadingImage ? (
            <ActivityIndicator color="#00C853" style={styles.avatarUploadIndicator} />
          ) : user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initials}</Text>
          )}
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={10} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>

      {/* User info */}
      <View style={styles.userInfoRow}>
        <Text style={styles.userName}>{user?.name ?? 'مستخدم'}</Text>
        <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formColumn, { maxWidth: contentMaxWidth }]}>

          {/* ── Income ── */}
          <Section title="الدخل الشهري" subtitle="راتبك وأي مصادر دخل أخرى" icon="wallet-outline">
            <View style={rowStyle}>
              <NumField grow={isWide} label="الراتب الشهري" value={salary} onChange={setSalary} icon="wallet-outline" required />
              <NumField grow={isWide} label="دخل إضافي" value={extraIncome} onChange={setExtraIncome} icon="card-outline" />
            </View>
          </Section>

          {/* ── Expenses & commitments ── */}
          <Section title="المصروفات والالتزامات" subtitle="ما يخرج من دخلك كل شهر" icon="cart-outline">
            <View style={rowStyle}>
              <NumField grow={isWide} label="المصروفات الشهرية" value={expenses} onChange={setExpenses} icon="cart-outline" />
              <NumField grow={isWide} label="الالتزامات الشهرية" value={commitments} onChange={setCommitments} icon="document-text-outline" />
            </View>
          </Section>

          {/* ── Savings & personal ── */}
          <Section title="الادخار والمعلومات الشخصية" subtitle="مدخراتك الحالية وعمرك" icon="trending-up-outline">
            <View style={rowStyle}>
              <NumField grow={isWide} label="المدخرات الحالية" value={savings} onChange={setSavings} icon="trending-up-outline" />
              <NumField grow={isWide} label="العمر" value={age} onChange={setAge} icon="calendar-outline" suffix={null} placeholder="25" />
            </View>
          </Section>

          {/* ── Goal selection ── */}
          <Section title="الهدف المالي" subtitle="اختر هدفك الأساسي للفترة القادمة" icon="flag-outline">
            <View style={styles.goalsGrid}>
              {GOALS.map(g => {
                const active = goal === g.key;
                return (
                  <TouchableOpacity
                    key={g.key}
                    style={[styles.goalCard, active && styles.goalCardActive]}
                    onPress={() => setGoal(g.key)}
                    activeOpacity={0.8}
                  >
                    {active && (
                      <View style={styles.goalCheck}>
                        <Ionicons name="checkmark" size={10} color="#000" />
                      </View>
                    )}
                    <View style={[styles.goalIconBox, active && styles.goalIconBoxActive]}>
                      <Ionicons name={g.icon as any} size={22} color={active ? '#00C853' : '#8B9BB4'} />
                    </View>
                    <Text style={[styles.goalLabel, active && styles.goalLabelActive]}>{g.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Section>
        </View>
      </ScrollView>

      {/* Save button */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <View style={[styles.formColumn, { maxWidth: contentMaxWidth }]}>
          <TouchableOpacity
            style={[styles.saveBtn, (saving || saved) && { opacity: 0.85 }, saved && { backgroundColor: '#00A843' }]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <Ionicons name={saved ? 'checkmark-circle' : 'cloud-upload-outline'} size={20} color="#000" />
            )}
            <Text style={styles.saveBtnText}>
              {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ بنجاح!' : 'حفظ الملف المالي'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20,
    paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#1E3050', gap: 12,
  },
  logoutBtn: {
    width: 38, height: 38, borderRadius: 12, backgroundColor: '#FF444415',
    borderWidth: 1, borderColor: '#FF444430', alignItems: 'center', justifyContent: 'center',
  },
  headerTextArea: { flex: 1, alignItems: 'flex-end' },
  headerTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSubRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  headerSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  avatarBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#00C85320', borderWidth: 1.5, borderColor: '#00C85460',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: '#00C853', fontSize: 18, fontFamily: 'Inter_700Bold' },
  avatarUploadIndicator: { position: 'absolute' },
  cameraIcon: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#00C853', width: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  userInfoRow: { paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  userName: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  userEmail: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  content: { padding: 20, alignItems: 'center' },
  formColumn: { width: '100%', alignSelf: 'center' },
  // Two-column layout on wide screens; RTL order (first field on the right)
  fieldRowWide: { flexDirection: 'row-reverse', gap: 16 },
  goalsGrid: {
    flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 12,
    justifyContent: 'flex-start', paddingBottom: 16,
  },
  goalCard: {
    alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#152038', borderRadius: 16, borderWidth: 1, borderColor: '#1E3050',
    paddingVertical: 16, flexGrow: 1, flexBasis: 96, maxWidth: 160,
  },
  goalCardActive: { borderColor: '#00C853', backgroundColor: '#00C85312' },
  goalCheck: {
    position: 'absolute', top: 8, left: 8, width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#00C853', alignItems: 'center', justifyContent: 'center',
  },
  goalIconBox: {
    width: 44, height: 44, borderRadius: 13, backgroundColor: '#1E305060',
    alignItems: 'center', justifyContent: 'center',
  },
  goalIconBoxActive: { backgroundColor: '#00C85320' },
  goalLabel: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium' },
  goalLabelActive: { color: '#00C853', fontFamily: 'Inter_600SemiBold' },
  bottomBar: {
    paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426',
    borderTopWidth: 1, borderTopColor: '#1E3050', alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: '#00C853', borderRadius: 16, height: 54,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  saveBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
